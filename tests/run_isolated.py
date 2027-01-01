"""Windows loopback runner. Start in the repository root. See tests/README.md."""
import os
import secrets
import socket
import subprocess as sp
import sys
import tempfile
import time
from pathlib import Path
from contextlib import ExitStack

pg = Path(os.environ.get("UDA_PG_BIN", "C:/Program Files/PostgreSQL/17/bin"))
allowed = {"pytest", "spec", "consultation-retry", *(p.stem for p in Path("tests/e2e").glob("*.cjs"))}
allowed.update(('report-worker','report-checkpoint','report-day','report-station'))
if len(sys.argv) < 2 or not set(sys.argv[1:]) <= allowed:
    sys.exit("Choose a test group from " + ", ".join(sorted(allowed)))

if "consultation-retry" in sys.argv:
    sys.argv[sys.argv.index("consultation-retry")] = "consultation-livekit"
    os.environ["UDA_E2E_SIGN_RETRY"] = "1"
else:
    os.environ["UDA_E2E_SIGN_RETRY"] = "0"

root=Path.cwd()
temp = tempfile.TemporaryDirectory(prefix='uda-qa-', ignore_cleanup_errors=True)
work = Path(temp.name)

def port(kind=socket.SOCK_STREAM):
    with socket.socket(socket.AF_INET, kind) as s:
        s.bind(('127.0.0.1',0))
        return s.getsockname()[1]
def run(*args,**kw):
    sp.run(args,check=True,**kw)
secret=secrets.token_hex(20)
pw=work/'password'
pw.write_text(secret)
dbport=port()
data=work/'pg'
run(pg/'initdb.exe','-D',data,'-U','qa','-E','UTF8','--locale=C','--no-sync','-A','scram-sha-256','--pwfile',pw,stdout=sp.DEVNULL)
pw.unlink()
run(pg/'pg_ctl.exe','-D',data,'-l',work/'pg.log','-o',f'-h 127.0.0.1 -p {dbport} -F','-w','start')
with ExitStack() as stack:
    stack.callback(temp.cleanup)
    stack.callback(run,pg/'pg_ctl.exe','-D',data,'-m','fast','-w','stop')
    db=f'postgresql+psycopg://qa:{secret}@127.0.0.1:{dbport}/postgres'
    os.environ.update(UDA_TEST_DATABASE_URL=db,UDA_DATABASE_URL=db,UDA_AUTH_SECRET=secrets.token_hex(32),PYTHONPATH='apps/server;.',UDA_KAFKA_BOOTSTRAP_SERVERS='127.0.0.1:1',UDA_ISLES_BASE_URL='',UDA_LIVEKIT_URL='',UDA_LIVEKIT_API_KEY='',UDA_LIVEKIT_API_SECRET='')
    if sys.argv[1]=='pytest':
        sys.exit(sp.call([sys.executable,'-m','pytest','tests','-q','-rs','--tb=short','--disable-warnings']))
    import psycopg
    sys.path.insert(0,str(root/'apps/server'))
    from app.core.security import hash_password
    with psycopg.connect(db.replace('+psycopg',''), autocommit=True) as con:
        for f in sorted(Path('ops/docker/postgres/init').glob('*.sql')):
            con.execute(f.read_text(encoding='utf8'))
        con.execute("SET search_path = app_runtime, public")
        if 'consultation-livekit' in sys.argv:
            # The LiveKit campaign starts with a fresh request on the critical study.
            con.execute("UPDATE consultation_session SET status='CANCELLED' WHERE external_id='CON-0913-018'")
        if sys.argv[1] in ('report-users','report-day'):
            con.execute("""WITH added AS (
              INSERT INTO app_user(user_id,username,email,full_name,department,organization,employee_id)
              SELECT gen_random_uuid(),'reader'||i,'reader'||i||'@uda.local','Reader '||i,
                     'Radiology','UDA Emergency Hospital','QA-'||i FROM generate_series(1,10) i
              RETURNING user_id)
              INSERT INTO user_role(user_id,role_id)
              SELECT user_id,role_id FROM added CROSS JOIN role WHERE role_name='radiologist'""")
        con.execute("UPDATE app_user SET password_hash=%s",(hash_password('Pass@123'),))
        con.execute("""UPDATE series SET metadata='{"dims":[2,2,1]}',voxel_spacing='[2,3,4]',
        affine_matrix='[[2,0,0,0],[0,3,0,0],[0,0,4,0],[0,0,0,1]]'
        WHERE study_id=(SELECT study_id FROM study WHERE external_id='AIS-240913-084') AND sequence_type='DWI'""")
        con.execute("""UPDATE report SET signed_by=(SELECT user_id FROM app_user WHERE username='lena.morgan')
            WHERE study_id=(SELECT study_id FROM study WHERE external_id='AIS-240913-063') AND status='SIGNED'""")
        grid=con.execute("""UPDATE storage_object so SET file_hash=repeat('a',64)
            FROM series se JOIN study s ON se.study_id=s.study_id WHERE so.series_id=se.series_id AND
            s.external_id='AIS-240913-084' AND se.sequence_type='DWI' RETURNING so.series_id,so.storage_object_id""").fetchone()
        os.environ.update(QA_SERIES=str(grid[0]),QA_STORAGE=str(grid[1]))
    api,web,lk=port(),port(),port()
    origin=f'http://127.0.0.1:{web}'
    backend=f'http://127.0.0.1:{api}'
    os.environ.update(UDA_API_PROXY=backend, UDA_E2E_WEB_ORIGIN=origin,UDA_API_BASE=backend+'/api/v1',
        UDA_ISOLATED_TEST_DB='1',UDA_DEMO_PASSWORD='Pass@123',UDA_E2E_PASSWORD='Pass@123',
        UDA_E2E_MEMBER_PASSWORD='Pass@123',UDA_E2E_CHAIR_PASSWORD='Pass@123',IT_TEST_API=backend,
        IT_TEST_WEB=origin,IT_TEST_DISPOSABLE='yes',CHROME_BIN='C:/Program Files/Google/Chrome/Application/chrome.exe',
        UDA_BACKUP_DIR=str(work/'backup'),UDA_PG_BIN=str(pg),NODE_PATH=str(root/'tests/e2e/node_modules'),

        UDA_ISOLATED_PHYSICIAN_TEST='1',VITE_API_BASE_URL=origin,VITE_API_URL='')
    if sys.argv[1:] == ['report-worker']:
        run(sys.executable,'tests/e2e/report_worker.py')
        sys.exit(0)
    def launch(name,number,*args):
        log=stack.enter_context(open(work/(name+'.log'),'w'))
        proc=sp.Popen(args,stdout=log,stderr=log,creationflags=sp.CREATE_NO_WINDOW)
        def stop():
            proc.terminate()
            proc.wait()
        stack.callback(stop)
        for _ in range(180):
            if proc.poll() is not None:raise RuntimeError((work/(name+'.log')).read_text()[-1000:])
            try:
                with socket.create_connection(('127.0.0.1',number),.3):return
            except OSError:time.sleep(.25)
        raise RuntimeError(name)
    print(work,flush=True)
    if 'consultation-livekit' in sys.argv:
        config=work/'livekit.yaml'
        key=secrets.token_hex(24)
        os.environ.update(UDA_LIVEKIT_URL=f'ws://127.0.0.1:{lk}', UDA_LIVEKIT_API_KEY='devkey', UDA_LIVEKIT_API_SECRET=key)
        config.write_text(f"port: {lk}\nbind_addresses: ['127.0.0.1']\nrtc:\n  node_ip: 127.0.0.1\n  use_external_ip: false\n  tcp_port: {port()}\n  ips:\n    includes: ['127.0.0.1/32']\n  udp_port: {port(socket.SOCK_DGRAM)}\n  enable_loopback_candidate: true\nkeys:\n  devkey: {key}\n")
        launch('lk',lk,'livekit-server','--config',str(config))
    if sys.argv[1] in ('order-live','report-checkpoint','report-day','report-station'):
        os.environ.update(UDA_INFERENCE_ARTIFACT_DIR=str(work/'artifacts'),UDA_ISLES_LOCAL_DIR=str(root/'src/data/ISLES-2022'))
    if sys.argv[1]=='report-station':
        os.environ['UDA_ISLES_LOCAL_DIR']=str(work/'incoming')
    launch('api',api,sys.executable,'-m','uvicorn','app.main:app','--port',str(api))
    if sys.argv[1]=='order-live':
        run(sys.executable,'tests/e2e/order_live.py')
    if sys.argv[1]=='report-day':
        run(sys.executable,'-u','tests/e2e/report_checkpoint.py','day')
        sys.exit(0)
    if sys.argv[1:] == ['report-checkpoint']:
        run(sys.executable,'tests/e2e/report_checkpoint.py')
        sys.exit(0)
    mode = ['preview'] if sys.argv[1] in ('report-performance','report-users','report-workspaces','report-checkpoint','report-station','consultation-latency') else []
    preview_args = []
    if sys.argv[1] in ('report-workspaces','report-station','consultation-latency'):
        output = str(work/'web')
        run('node','node_modules/vite/bin/vite.js','build','apps/web','--outDir',output,
            env={**os.environ, 'VITE_API_BASE_URL':'/'})
        preview_args = ['--outDir',output]
    launch('vite',web,'node','node_modules/vite/bin/vite.js',*mode,'apps/web','--host','127.0.0.1','--port',str(web),*preview_args)
    if sys.argv[1]=='report-station':
        run(sys.executable,'-u','tests/e2e/report_checkpoint.py','station')
        sys.exit(0)
    errors=[]
    for arg in sys.argv[1:]:
        print('Running',arg,flush=True)
        if arg=='spec':
            cmd=['node','tests/e2e/node_modules/@playwright/test/cli.js','test','-c','tests/e2e/playwright.config.ts','--workers=1','--reporter=list','--output',str(work/'results')]
        else:
            cmd=['node',str(root/'tests/e2e'/(arg+'.cjs'))]
        if sp.call(cmd, timeout=900 if arg=='report-workspaces' else 300, cwd='apps/web' if arg.startswith('physician') else '.'):errors.append(arg)
        print('Finished',arg,flush=True)
    print('Failed:',errors)
    sys.exit(bool(errors))

