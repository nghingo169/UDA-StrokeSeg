"""CLI for isolated demo databases. Uses an explicit connection and never the app default."""
import argparse
import json
import os
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

import psycopg

from .manifest import build
from .runner import run


def main(argv=None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("mode",choices=("inventory","plan","trial","apply","verify"))
    parser.add_argument("--date",type=date.fromisoformat,default=date.today())
    parser.add_argument("--confirm-db")
    args = parser.parse_args(argv)
    anchor = datetime.combine(args.date,time(9),timezone(timedelta(hours=7)))
    root = Path(".cache/demo36")
    if args.mode=="plan":
        print(json.dumps(build(anchor),default=str,indent=2))
        return 0
    url = os.environ.get("UDA_DEMO_DATABASE_URL","").replace("+psycopg","")
    if not url or os.environ.get("UDA_DEMO_MODE")!="true":
        print("Set UDA_DEMO_DATABASE_URL and UDA_DEMO_MODE=true for an isolated database.")
        return 2
    try:
        with psycopg.connect(url,autocommit=True,prepare_threshold=None) as conn:
            if conn.info.dbname!="uda_demo36" or (args.mode=="apply" and args.confirm_db!=conn.info.dbname):
                print("Expected uda_demo36 and matching --confirm-db for apply.")
                return 2
            conn.execute("SET search_path=app_runtime,public")
            result = run(conn,anchor,root,args.mode)
        root.mkdir(parents=True,exist_ok=True)
        body = json.dumps(result,indent=2)
        (root/f"{args.mode}.json").write_text(body,encoding="utf8")
        if "counts" in result:
            rows = [f"| {t} | {n} |" for t,n in result["counts"].items()]
            (root/"coverage.md").write_text("\n".join(["| Table | Count |","|---|---:|",*rows]),encoding="utf8")
        print(body)
        return 0
    except ValueError as error:
        print(error)
        return 1
    except psycopg.Error as error:
        print("Database error",type(error).__name__,error.sqlstate)
        return 1


if __name__=="__main__":
    raise SystemExit(main())
