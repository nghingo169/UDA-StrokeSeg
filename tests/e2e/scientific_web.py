"""Run queue (requires UDA_TARGET_STUDY), read, or brush (local clone only)."""
import argparse
import os
import socket
import subprocess
import sys
import time

import psycopg
from sqlalchemy.engine import make_url

from retained_web import config, port, root


def database(mode):
    if mode != "brush":
        return config["UDA_DATABASE_URL"]
    url = make_url(os.environ["UDA_CLONE_DATABASE_URL"])
    if (url.host not in ("localhost", "127.0.0.1") or url.port != 59474
            or url.database != "uda_inference_clone" or url.query
            or url.drivername not in ("postgresql", "postgresql+psycopg")):
        raise SystemExit("Brush requires localhost:59474/uda_inference_clone")
    return url.set(drivername="postgresql+psycopg", host="127.0.0.1").render_as_string(hide_password=False)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["queue", "read", "brush"])
    mode = parser.parse_args().mode
    password = os.environ.get("UDA_E2E_PASSWORD") or config.get("UDA_E2E_PASSWORD")
    if not password or (mode == "queue" and not os.environ.get("UDA_TARGET_STUDY")):
        raise SystemExit("Missing UDA_E2E_PASSWORD or queue target")
    url = database(mode)
    if mode == "brush":
        for key in ("PGHOSTADDR", "PGSERVICE"):
            os.environ.pop(key, None)
    with psycopg.connect(url.replace("+psycopg:", ":"), connect_timeout=15,
                         sslmode="disable" if mode == "brush" else "require") as db:
        db.execute("SET TRANSACTION READ ONLY")
        if mode == "brush":
            if db.execute("SELECT current_database()").fetchone()[0] != "uda_inference_clone":
                raise SystemExit("Unexpected brush database")
        elif db.execute("""SELECT count(*),count(r.study_id),count(p.study_id)
                FROM app_runtime.study r FULL JOIN public.study p USING(study_id)""").fetchone() != (60, 60, 60):
            raise SystemExit("Unexpected retained cohort")

    api, web = port(), port()
    origin = f"http://127.0.0.1:{web}"
    env = {**os.environ, "PYTHONPATH": f"apps/server{os.pathsep}.", "UDA_DATABASE_URL": url,
           "VITE_API_BASE_URL": origin, "UDA_API_PROXY": f"http://127.0.0.1:{api}"}
    env.pop("UDA_E2E_PASSWORD", None)
    processes = []
    (root / ".cache").mkdir(exist_ok=True)
    try:
        for args, cwd, number in [
            ([sys.executable, "-m", "uvicorn", "app.main:app", "--no-access-log", "--log-level", "warning"], root, api),
            (["node", "../../node_modules/vite/bin/vite.js", "--strictPort"], root / "apps/web", web),
        ]:
            proc = subprocess.Popen([*args, "--host", "127.0.0.1", "--port", str(number)],
                                    env=env, cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            processes.append(proc)
            for _ in range(100):
                if proc.poll() is not None:
                    raise SystemExit(f"Local server exited on port {number}")
                try:
                    with socket.create_connection(("127.0.0.1", number), timeout=1):
                        break
                except OSError:
                    time.sleep(0.3)
            else:
                raise SystemExit("Local server not ready")
        client = {**os.environ, "UDA_E2E_PASSWORD": password, "BASE": origin,
                  "UDA_BRUSH_CLONE": origin if mode == "brush" else ""}
        return subprocess.call(["node", "tests/e2e/scientific_web.cjs", mode], env=client, cwd=root)
    finally:
        for proc in reversed(processes):
            proc.terminate()
            proc.wait()


if __name__ == "__main__":
    sys.exit(main())
