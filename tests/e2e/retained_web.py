"""Local web/API runner against the configured, already seeded 60-case database."""
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import time

import psycopg
from dotenv import dotenv_values

root = Path(__file__).resolve().parents[2]
config = dotenv_values(root / "apps/server/.env")


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def main():
    password = os.environ.get("UDA_E2E_PASSWORD") or config.get("UDA_E2E_PASSWORD")
    if not password:
        raise SystemExit("Missing UDA_E2E_PASSWORD")
    url = config["UDA_DATABASE_URL"]
    with psycopg.connect(url.replace("+psycopg", ""), sslmode="require") as db:
        db.execute("SET TRANSACTION READ ONLY")
        cohort = db.execute("""SELECT count(*),count(r.study_id),count(p.study_id)
            FROM app_runtime.study r FULL JOIN public.study p USING(study_id)""").fetchone()
        if cohort != (60,60,60):
            raise SystemExit("Unexpected case set")
        print("Published and runtime studies:", cohort, flush=True)
    api, web = port(), port()
    origin = f"http://127.0.0.1:{web}"
    env = {**os.environ, "PYTHONPATH": f"apps/server{os.pathsep}.", "UDA_DATABASE_URL": url,
           "VITE_API_BASE_URL": origin, "UDA_API_PROXY": f"http://127.0.0.1:{api}"}
    env.pop("UDA_E2E_PASSWORD", None)
    processes = []
    (root/".cache").mkdir(exist_ok=True)
    with (root/".cache/retained-server.log").open("w",encoding="utf8") as log:
        try:
            for args, cwd in [
                ([sys.executable,"-m","uvicorn","app.main:app","--host","127.0.0.1","--port",str(api),"--no-access-log","--log-level","warning"],root),
                (["node","../../node_modules/vite/bin/vite.js","--host","127.0.0.1","--port",str(web)],root/"apps/web")]:
                processes.append(subprocess.Popen(args,cwd=cwd,env=env,stdout=log,stderr=log))
            for p in (api,web):
                for _ in range(90):
                    try:
                        with socket.create_connection(("127.0.0.1",p),timeout=1):
                            break
                    except OSError:
                        time.sleep(0.5)
                else:
                    raise SystemExit("Local server not ready")
            client = {**os.environ, "UDA_E2E_PASSWORD":password,"BASE":origin,
                      "E2E_MARKER":secrets.token_hex(5)}
            return subprocess.call(["node","tests/e2e/retained_web.cjs",*sys.argv[1:]],env=client,cwd=root)
        finally:
            for proc in processes:
                proc.terminate()
                proc.wait()


if __name__ == "__main__":
    sys.exit(main())
