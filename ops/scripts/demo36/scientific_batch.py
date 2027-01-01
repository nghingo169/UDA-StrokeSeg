"""Resumable real inference on the retained ISLES cohort. Run as a module from repo root."""
import argparse
import hashlib
import json
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

import httpx
import psycopg
from dotenv import dotenv_values
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

CLOUD = os.getenv('UDA_RETAINED_WORKER') == '1'
LOCAL = {} if CLOUD else dotenv_values('apps/server/.env')
CFG = {**LOCAL, **os.environ}
ROOT = Path('.cache/scientific-60')
CHECKPOINT = Path('notes/report/model/scientific-proposed-uda-strokeseg-best.pt')
SHA = 'e55d5fee7429bb9031d7b2289aa38346b4bf1c3fcaa260e20d03a39d5abb1592'
TAG = 'scientific-' + SHA[:12]
BASE = (CFG.get('UDA_ISLES_BASE_URL') or CFG.get('ISLES_BASE_URL') or
        CFG.get('VITE_ISLES_BASE_URL') or '').rstrip('/')
BACKUP = ROOT / 'baseline.json'
# Canonical digest of the 180 source records in the retained baseline.
SOURCE_SHA = '020c3157202e08f0d9694eb012adf185c01467b0518e67021bc6cbe1418e84ec'


def require(ok, msg):
    if not ok:
        raise RuntimeError(msg)


def connect():
    db = psycopg.connect(CFG['UDA_DATABASE_URL'].replace('+psycopg','',1),sslmode='require',
                         prepare_threshold=None,autocommit=True,row_factory=dict_row)
    db.execute("SET search_path=app_runtime,public")
    return db


def cohort(db):
    rows = db.execute("""
        SELECT s.external_id,s.study_id::text, se.sequence_type,so.object_key,so.file_hash
        FROM study s JOIN public.study p USING(study_id)
        JOIN series se ON s.study_id=se.study_id JOIN storage_object so USING(series_id)
        WHERE so.bucket='isles-2022' AND se.sequence_type IN ('DWI','ADC','FLAIR')
        ORDER BY s.external_id,se.sequence_type
    """).fetchall()
    require(len(rows)==180 and len({r['study_id'] for r in rows})==60, 'Unexpected source cohort')
    return rows


def protected(db):
    return db.execute("""
        SELECT 'report' kind,report_id::text id,md5(to_jsonb(r)::text) digest FROM report r
        UNION ALL SELECT 'public.report',report_id::text,md5(to_jsonb(r)::text) FROM public.report r
        UNION ALL SELECT 'revision',mask_id::text,md5(to_jsonb(r)::text) FROM mask_revision_snapshot r
        UNION ALL SELECT 'protected',mask_id::text,md5(to_jsonb(r)::text) FROM segmentation_mask r
          WHERE mask_type IN ('HUMAN_REVISION','SIGNED_SNAPSHOT')
        UNION ALL SELECT 'clinical',study_id::text,md5(to_jsonb(r)::text) FROM study r
          WHERE EXISTS(SELECT 1 FROM report WHERE study_id=r.study_id) OR
                EXISTS(SELECT 1 FROM segmentation_mask WHERE study_id=r.study_id AND mask_type='HUMAN_REVISION')
        ORDER BY 1,2
    """).fetchall()


def fetch(client,row):
    key=row['object_key']
    require(re.fullmatch(r'sub-strokecase\d+/ses-\d+/(dwi|anat)/[\w.-]+\.nii\.gz',key), 'Unexpected input key')
    path=ROOT/'inputs'/key
    path.parent.mkdir(exist_ok=True,parents=True)
    for attempt in range(4):
        try:
            data=path.read_bytes() if path.exists() else client.get(BASE+'/'+key).raise_for_status().content
            require(hashlib.sha256(data).hexdigest()==row['file_hash'], 'Source checksum mismatch '+key)
            if not path.exists():
                path.write_bytes(data)
            return
        except httpx.HTTPError:
            if attempt==3:
                raise
            time.sleep(2**attempt)


def prepare():
    ROOT.mkdir(parents=True,exist_ok=True)
    with connect() as db:
        rows=cohort(db)
        original=protected(db)
        require(sum(r['kind']=='clinical' for r in original)==17,'Protected set changed')
        before=dict(inputs=rows,protected=original)
        if not BACKUP.exists():
            with BACKUP.open('x') as f:
                json.dump(before,f)
        require(json.loads(BACKUP.read_text())==before,'Baseline differs')
        print('Baseline captured',len(original),'protected digests,',len(rows),'source objects',flush=True)
    with httpx.Client(timeout=90) as client,ThreadPoolExecutor(max_workers=4) as pool:
        for i,_ in enumerate(pool.map(lambda row:fetch(client,row),rows),1):
            if i%15==0:
                print(i,'inputs verified',flush=True)


def register(db,model):
    with db.transaction():
        db.execute("LOCK TABLE model_version IN SHARE ROW EXCLUSIVE MODE")
        allowed=sorted({r['study_id'] for r in cohort(db)})
        current=db.execute("SELECT version_id,hyperparameters FROM model_version WHERE version_tag=%s AND deployment_status='DEPLOYED'",(TAG,)).fetchone()
        if current:
            require(current['hyperparameters']['checkpoint_sha256']==SHA,'Unexpected model digest')
            require(current['hyperparameters'].get('demo_only') is True,'Not the demo deployment')
            if 'retained_ids' not in current['hyperparameters']:
                db.execute("UPDATE model_version SET hyperparameters=hyperparameters || %s WHERE version_id=%s",
                           (Jsonb(dict(retained_ids=allowed)),current['version_id']))
            else:
                require(current['hyperparameters']['retained_ids']==allowed,'Cohort changed')
            return current['version_id']
        # Retire only the legacy synthetic deployment on this fixture database.
        require(db.execute("SELECT 1 FROM app_state WHERE state_key='retained:v1'").fetchone(),'Missing retained marker')
        require(not db.execute("SELECT 1 FROM inference_task WHERE status IN ('QUEUED','RUNNING')").fetchone(),'Busy queue')
        active=db.execute("""SELECT model_id,version_tag,hyperparameters FROM model_version
                             WHERE deployment_status IN ('ACTIVE','DEPLOYED')""").fetchall()
        require(len(active)==1 and active[0]['version_tag']=='v2.4.1' and not active[0]['hyperparameters'].get('checkpoint_sha256'),'Unexpected deployment')
        db.execute("UPDATE model_version SET deployment_status='INACTIVE' WHERE deployment_status='DEPLOYED'")
        row=db.execute("""INSERT INTO model_version(model_id,version_tag,architecture,input_modalities,
            hyperparameters,deployment_status,deployed_at,imported_at,checked_sha256)
            VALUES (%s,%s,'ScientificStrokeNet3D','["DWI","ADC","FLAIR"]',%s,'DEPLOYED',now(),now(),%s)
            RETURNING version_id""",(active[0]['model_id'],TAG,Jsonb(dict(checkpoint_sha256=SHA,
            filename=CHECKPOINT.name,threshold=model.threshold,condition=model.condition,demo_only=True,retained_ids=allowed)),SHA)).fetchone()
        return row['version_id']


def validate_bucket():
    url=urlsplit(BASE)
    require(url.scheme=='https' and re.fullmatch(r'[a-z0-9]+\.supabase\.co',url.netloc) and
            url.path=='/storage/v1/object/public/isles-2022' and not url.query and not url.fragment,
            'Unexpected bucket')


def upload(path,key):
    validate_bucket()
    token=CFG['SUPABASE_SERVICE_ROLE_KEY']
    headers={'apikey':token,'Content-Type':'application/gzip'}
    if not token.startswith('sb_secret_'):
        headers['Authorization']='Bearer '+token
    data=path.read_bytes()
    with httpx.Client(timeout=45) as client:
        response=client.post(BASE.replace('/object/public/','/object/')+'/'+key,headers=headers,content=data)
        if response.status_code not in (200,201,409):
            raise ValueError('Storage upload '+str(response.status_code)+' '+response.text[:120])
        actual=client.get(BASE+'/'+key).raise_for_status().content
        require(actual==data,'Storage readback differs')
    return hashlib.sha256(data).hexdigest()


def execute_task(db,task,inputs,paths,model):
    from apps.event_bus.workers import inference_dispatch_worker as worker
    from uuid import uuid4
    version=task['version_id']
    try:
        db.execute("""INSERT INTO app_state(state_key,state) VALUES ('inference_worker',%s)
            ON CONFLICT(state_key) DO UPDATE SET state=excluded.state,updated_at=now()""",
            (Jsonb(dict(version=str(version),device='cpu',gpu=None)),))
        path=ROOT/'outputs'/str(task['task_id'])/'mask.nii.gz'
        if CLOUD:
            from apps.ai_pipeline.pipeline.cpu_stages import infer
            result=infer(CHECKPOINT,model,paths,path)
        else:
            from apps.ai_pipeline.pipeline.clinical_output import enrich
            result=enrich(path, worker.run_inference(model, *paths, path), source_paths=paths)
        if CLOUD:
            validate_deployment(db,version)
        key=f"predictions/{SHA[:16]}/{task['task_id']}/{uuid4()}/mask.nii.gz"
        result['artifact_sha256']=upload(path,key)
        result['input_sha256']={m:r['file_hash'] for m,r in inputs.items()}
        result['storage']='isles-2022'
        require(worker.finish(db,task,key,BASE+'/'+key,result),'Task no longer active')
    except Exception as exc:
        db.execute("""UPDATE inference_task SET status='FAILED',execution_status='FAILED',
            completed_at=now(),error_message=%s WHERE task_id=%s AND status='RUNNING' AND started_at=%s""",
            (type(exc).__name__,task['task_id'],task['started_at']))
        raise
    return result


def validate_deployment(db,expected_version=None):
    versions=db.execute("""SELECT version_id,hyperparameters FROM model_version
        WHERE deployment_status='DEPLOYED' AND version_tag=%s""",(TAG,)).fetchall()
    require(len(versions)==1,'Unexpected deployment')
    version=versions[0]['version_id']
    params=versions[0]['hyperparameters'] or {}
    require((expected_version is None or version==expected_version) and
            params.get('checkpoint_sha256')==SHA and params.get('demo_only') is True,
            'Unexpected deployment')
    rows=sorted(cohort(db),key=lambda r:(r['study_id'],r['sequence_type']))
    require(hashlib.sha256(json.dumps(rows,sort_keys=True).encode()).hexdigest()==SOURCE_SHA,
            'Retained source manifest changed')
    require(params.get('retained_ids')==sorted({r['study_id'] for r in rows}),'Cohort changed')
    return version,rows


def serve(once):
    require(CFG.get('UDA_DATABASE_URL'),'Missing UDA_DATABASE_URL')
    require(not LOCAL.get('UDA_DATABASE_URL') or LOCAL['UDA_DATABASE_URL']==CFG['UDA_DATABASE_URL'],
            'UDA_DATABASE_URL differs from apps/server/.env. Check the API and worker database configuration.')
    require(CFG.get('SUPABASE_SERVICE_ROLE_KEY'), 'Missing SUPABASE_SERVICE_ROLE_KEY')
    validate_bucket()
    print('Loading UDA-StrokeSeg checkpoint on CPU...', flush=True)
    import sys
    from apps.event_bus.workers import inference_dispatch_worker as worker
    sys.path.insert(0,str(Path('apps/server').resolve()))
    os.environ['UDA_DATABASE_URL']=CFG['UDA_DATABASE_URL']
    if CLOUD:
        from apps.ai_pipeline.pipeline.cpu_stages import check
        model=check(CHECKPOINT,SHA)
    else:
        import torch
        from apps.event_bus.workers.intake_validation_worker import reconcile_pending
        torch.set_num_threads(min(6,os.cpu_count() or 1))
        model=worker.load_model(CHECKPOINT,'cpu',SHA)
    require(not model.smoke_test and model.condition=='proposed_uda_strokeseg','Invalid checkpoint')
    with connect() as db:
        version=None
        last=None
        while True:
            if last is None or time.monotonic()-last>10:
                version,_=validate_deployment(db,version)
                # The local watchdog expires tasks for all deployments.
                if not CLOUD:
                    reconcile_pending()
                db.execute("""INSERT INTO app_state(state_key,state) VALUES ('inference_worker',%s)
                    ON CONFLICT(state_key) DO UPDATE SET state=excluded.state,updated_at=now()""",
                    (Jsonb(dict(version=str(version),device='cpu',gpu=None)),))
                if last is None:
                    print(f'Inference ready | {TAG} | CPU | scientific-strokeseg',flush=True)
                last=time.monotonic()
            with db.transaction():
                task=worker.claim(db,version)
                if task:
                    _,rows=validate_deployment(db,version)
                    inputs={r['sequence_type']:r for r in rows if r['study_id']==str(task['study_id'])}
                    require(set(inputs)==set(worker.MODALITIES),'Task outside retained cohort')
            if task:
                try:
                    with httpx.Client(timeout=45) as client:
                        for m in worker.MODALITIES:
                            fetch(client,inputs[m])
                    paths=[ROOT/'inputs'/inputs[m]['object_key'] for m in worker.MODALITIES]
                    result=execute_task(db,task,inputs,paths,model)
                    print(task['task_id'],'completed',result['lesion_volume_ml'],'mL',flush=True)
                except Exception as exc:
                    db.execute("""UPDATE inference_task SET status='FAILED',execution_status='FAILED',
                        completed_at=now(),error_message=%s WHERE task_id=%s AND status='RUNNING' AND started_at=%s""",
                        (type(exc).__name__,task['task_id'],task['started_at']))
                    if once:
                        raise
                    print(task['task_id'],type(exc).__name__,flush=True)
            elif not once:
                time.sleep(2)
            else:
                print("No queued task")
            if once:
                return


def run(limit, reserve):
    import torch
    from apps.event_bus.workers import inference_dispatch_worker as worker
    torch.set_num_threads(min(6,os.cpu_count() or 1))
    model=worker.load_model(CHECKPOINT,'cpu',SHA)
    require(not model.smoke_test and model.condition=='proposed_uda_strokeseg','Invalid checkpoint')
    baseline=json.loads(BACKUP.read_text())
    retained={r['id'] for r in baseline['protected'] if r['kind']=='clinical'}
    with connect() as db:
        rows=cohort(db)
        require(rows==baseline['inputs'] and protected(db)==baseline['protected'],'Baseline changed')
        version=register(db,model)
        print('Registered',version,flush=True)
        done={r['study_id'] for r in db.execute("""SELECT study_id::text FROM inference_task
             WHERE version_id=%s AND status='COMPLETED' AND output_metadata->>'checkpoint_sha256'=%s""",(version,SHA))}
        cases=sorted({(r['external_id'],r['study_id']) for r in rows},key=lambda pair:(pair[1] in retained,pair[0]))
        count=0
        for label,sid in cases:
            if sid in done or label==reserve:
                continue
            mode='comparison' if sid in retained else 'primary'
            inputs={row['sequence_type']:row for row in rows if row['study_id']==sid}
            paths=[ROOT/'inputs'/inputs[m]['object_key'] for m in worker.MODALITIES]
            for m,path in zip(worker.MODALITIES,paths):
                require(hashlib.sha256(path.read_bytes()).hexdigest()==inputs[m]['file_hash'],'Source changed')
            with db.transaction():
                db.execute('SELECT study_id FROM study WHERE study_id=%s FOR UPDATE',(sid,))
                pending=db.execute("SELECT status,version_id,output_metadata FROM inference_task WHERE study_id=%s AND status IN ('QUEUED','RUNNING') FOR UPDATE",(sid,)).fetchall()
                if pending:
                    require(len(pending)==1 and pending[0]['status']=='QUEUED' and pending[0]['version_id']==version
                            and (pending[0]['output_metadata'] or {}).get('mode')==mode,'Already running')
                else:
                    db.execute("""INSERT INTO inference_task(study_id,version_id,status,execution_status,
                        execution_queue,input_modalities,output_metadata)
                    VALUES (%s,%s,'QUEUED','QUEUED',%s,'["DWI","ADC","FLAIR"]',%s)""",
                    (sid,version,worker.QUEUE,Jsonb(dict(mode=mode))))
                task=worker.claim(db,version,sid)
                require(task and str(task['study_id'])==sid,'Other work pending')
            start=time.monotonic()
            result=execute_task(db,task,inputs,paths,model)
            count+=1
            print(len(done)+count,label,mode,result['lesion_volume_ml'],round(time.monotonic()-start,1),'s',flush=True)
            if count>=limit:
                break
        require(protected(db)==baseline['protected'],'Protected data changed')
        print('Protected records verified',flush=True)


def verify():
    """Read only. Fail if any result, source, or protected record differs."""
    baseline=json.loads(BACKUP.read_text())
    retained={r['id'] for r in baseline['protected'] if r['kind']=='clinical'}
    with connect() as db:
        db.execute("SET default_transaction_read_only=on")
        require(cohort(db)==baseline['inputs'] and protected(db)==baseline['protected'],'Baseline differs')
        tasks=db.execute("""
            SELECT DISTINCT ON (t.study_id) t.study_id::text AS sid,t.status,t.output_metadata AS meta,
                m.mask_id, m.object_key, l.lesion_volume, l.cluster_count, d.suggested_text,
                EXISTS(SELECT FROM audit_log a WHERE a.entity_id::text=t.task_id::text
                       AND a.action='INFERENCE_COMPLETED') AS audited
            FROM inference_task t JOIN model_version v USING(version_id)
            LEFT JOIN segmentation_mask m ON m.task_id=t.task_id AND m.mask_type='AI_DRAFT'
            LEFT JOIN lesion_measurement l ON l.mask_id=m.mask_id AND l.measurement_no=1
            LEFT JOIN diagnostic_suggestion d ON d.mask_id=m.mask_id AND d.measurement_no=1
            WHERE v.version_tag=%s AND t.execution_queue='scientific-strokeseg'
            ORDER BY t.study_id,t.created_at DESC
        """,(TAG,)).fetchall()
    require(len(tasks)==60,'Expected 60 studies')
    def check(t):
        result=t['meta']
        expected={r['sequence_type']:r['file_hash'] for r in baseline['inputs'] if r['study_id']==t['sid']}
        require(t['status']=='COMPLETED' and t['audited'] and result['checkpoint_sha256']==SHA
                and result['input_sha256']==expected and result['suggested_text'],'Invalid result')
        if t['sid'] in retained:
            require(result['mode']=='comparison' and not t['mask_id'],'Protected study got new draft')
        else:
            require(result['mode']=='primary' and t['object_key']==result['mask_url']
                    and abs(float(t['lesion_volume'])-result['lesion_volume_ml'])<0.0051
                    and t['cluster_count']==result['cluster_count']
                    and t['suggested_text']==result['suggested_text'],'Draft mismatch')
        require(result['mask_url'].startswith(BASE+'/predictions/'+SHA[:16]+'/'),'Unexpected artifact')
        data=client.get(result['mask_url']).raise_for_status().content
        require(hashlib.sha256(data).hexdigest()==result['artifact_sha256'],'Storage mismatch')
    with httpx.Client(timeout=60) as client, ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(check,tasks))
    print('60 verified predictions, 43 primary, 17 comparison, 180 source hashes, 73 protected digests')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--verify',action='store_true')
    group.add_argument('--serve',action='store_true')
    group.add_argument('--once',action='store_true')
    group.add_argument('--run',type=int,choices=range(1,61))
    parser.add_argument('--reserve')
    options=parser.parse_args()
    if CLOUD and not (options.once or options.serve):
        parser.error('Cloud worker only supports --serve or --once')
    if options.verify:
        verify()
    elif options.once or options.serve:
        serve(options.once)
    elif options.run:
        run(options.run,options.reserve)
    else:
        prepare()
