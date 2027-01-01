"""Measure the isolated intake-to-authenticated-download path with public MRI."""
import gzip, json, os, time
from argparse import Namespace
from pathlib import Path
from uuid import uuid4
import httpx, nibabel as nib, numpy as np, psycopg, torch
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from apps.ai_pipeline.pipeline.inference.model_loader import load_model
from apps.event_bus.workers.inference_dispatch_worker import claim, process

import sys, threading
mode=sys.argv[1] if len(sys.argv)>1 else 'trained-e2e'
env = os.environ
api = env['UDA_API_BASE']
assert env['UDA_ISOLATED_TEST_DB']=='1' and api.startswith('http://127.0.0.1:')
torch.set_num_threads(4)
clock=time.perf_counter
start=clock()
model=load_model(Path('notes/report/model/scientific-proposed-uda-strokeseg-best.pt'),'cpu')
assert not model.smoke_test
result=dict(sha256=model.sha256,load=clock()-start,runs=[])
print('Loaded',result,flush=True)
root=Path(env['UDA_ISLES_LOCAL_DIR'])
args=Namespace(input_root=root,source_base_url=None,artifact_dir=Path(env['UDA_INFERENCE_ARTIFACT_DIR']),
               artifact_base_url=api+'/series/inference-artifacts')
with httpx.Client(timeout=30,trust_env=False) as client, psycopg.connect(
    env['UDA_TEST_DATABASE_URL'].replace('+psycopg',''),autocommit=True,row_factory=dict_row) as db:
    db.execute('SET search_path TO app_runtime, public')
    def login(user):
        token=client.post(api+'/auth/login',json=dict(username=user,password=env['UDA_DEMO_PASSWORD'])).raise_for_status().json()['access_token']
        return {'Authorization':'Bearer '+token}
    it,reader=login('alex.nguyen'),login('lena.morgan')
    version=uuid4()
    db.execute("""INSERT INTO model_version(version_id,model_id,version_tag,hyperparameters,deployment_status)
        SELECT %s,model_id,'report-trained',%s,'ACTIVE' FROM model LIMIT 1""",
        (version,Jsonb({'checkpoint_sha256':model.sha256})))
    if mode=='day':
        readers=[login('reader'+str(k)) for k in range(1,11)]
        reader=readers[0]
        samples=[]
        stop=threading.Event()
        def read_list(k):
            while not stop.is_set():
                t0=clock()
                try:
                    r=client.get(api+'/studies',headers=readers[k],timeout=5)
                    count=len(r.json()) if r.status_code==200 else 0
                    status=r.status_code
                except httpx.HTTPError:
                    status=count=0
                samples.append([k+1,t0-origin,clock()-t0,status,count])
                stop.wait(1)
        origin=clock()
        threads=[threading.Thread(target=read_list,args=(k,),daemon=True) for k in range(10)]
        for thread in threads: thread.start()
    if mode=='station':
        from report_station import Station
        station=Station(root)
        args.artifact_base_url=env['UDA_E2E_WEB_ORIGIN']+'/api/v1/series/inference-artifacts'
    for i in range(1,51 if mode=='day' else 6):
        subject=f'sub-strokecase{i:04d}'
        stem=f'{subject}/ses-0001/'
        keys={k:stem+folder+'/'+subject+'_ses-0001_'+suffix+'.nii.gz' for k,folder,suffix in
              [('DWI','dwi','dwi'),('ADC','dwi','adc'),('FLAIR','anat','FLAIR')]}
        if mode=='station': station.transfer(keys)
        assert all((root/k).is_file() for k in keys.values())
        case=f'QA-MRI-{i:04d}'
        t=clock()
        intake=client.post(api+'/study-intake',headers=it,json=dict(accession=case,series=list(keys),**({'priority':'Critical'} if mode=='station' else {}))).raise_for_status()
        assert intake.status_code==201 and intake.json()['status']=='validated'
        with db.transaction():
            for seq,key in keys.items():
                assert db.execute("""INSERT INTO storage_object(series_id,bucket,object_key)
                  SELECT series_id,'isles-2022',%s FROM series JOIN study USING(study_id)
                  WHERE external_id=%s AND sequence_type=%s""",(key,case,seq)).rowcount==1
        registered=clock()
        response=client.post(api+'/studies/'+case+'/inference',headers=it,json={'model_version_id':str(version)})
        assert response.status_code==202,response.text
        queued=clock()
        task=claim(db,version)
        assert str(task['task_id'])==response.json()['task_id']
        claimed=clock()
        assert process(db,task,model,args)
        published=clock()
        row=db.execute("""SELECT t.output_metadata AS info,m.object_key,l.lesion_volume FROM inference_task t
            JOIN segmentation_mask m USING(task_id) JOIN lesion_measurement l USING(mask_id)
            WHERE t.task_id=%s AND t.status='COMPLETED' AND m.version_id=%s AND m.mask_type='AI_DRAFT'""",
            (task['task_id'],version)).fetchone()
        assert row['object_key'].startswith(args.artifact_base_url+'/')
        data=client.get(row['object_key'],headers=reader).raise_for_status().content
        done=clock()
        mask=nib.Nifti1Image.from_bytes(gzip.decompress(data))
        source=nib.load(root/keys['DWI'])
        assert mask.shape==source.shape[:3] and np.allclose(mask.affine,source.affine)
        vox=np.asarray(mask.dataobj)
        assert set(np.unique(vox))<={0,1} and int(vox.sum())==row['info']['lesion_voxels']
        assert row['info']['checkpoint_sha256']==model.sha256
        assert abs(float(row['lesion_volume'])-row['info']['lesion_volume_ml'])<.001
        run=dict(subject=subject,intake=registered-t,dispatch=queued-registered,claim=claimed-queued,
                 worker=published-claimed,download=done-published,total=done-t,voxels=int(vox.sum()),bytes=len(data))
        if mode=='station': run.update(station.observe(case,vox,row['object_key'],published))
        if mode=='day':
            run.update(offset=t-origin)
            Path('notes/report/review/day-reads.json').write_text(json.dumps(samples))
        print(run,flush=True)
        result['runs'].append(run)
        Path('notes/report/review/'+mode+'.json').write_text(json.dumps(result,indent=2))
    if mode=='day':
        stop.set()
        for thread in threads: thread.join()
        Path('notes/report/review/day-reads.json').write_text(json.dumps(samples))
    if mode=='station': station.close()




