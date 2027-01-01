"""Register local ISLES series in the disposable database after normal API intake."""
import os
from pathlib import Path
import httpx
import psycopg

env = os.environ
root = Path(env['UDA_ISLES_LOCAL_DIR'])
case = 'ORDER-MRI-0001'
with httpx.Client(base_url=env['UDA_API_BASE'], trust_env=False) as client:
    token = client.post('auth/login', json=dict(username='alex.nguyen', password=env['UDA_DEMO_PASSWORD'])).raise_for_status().json()['access_token']
    client.headers['Authorization'] = 'Bearer ' + token
    client.post('study-intake', json=dict(accession=case, series=['DWI', 'ADC', 'FLAIR'],
                priority='Critical', ordering_physician_id='00000000-0000-0000-0000-000000000024')).raise_for_status()
with psycopg.connect(env['UDA_TEST_DATABASE_URL'].replace('+psycopg', '')) as db:
    db.execute('SET search_path TO app_runtime, public')
    for seq in ('DWI', 'ADC', 'FLAIR'):
        source, = (root / 'sub-strokecase0001').glob('ses-0001/*/*_' + (seq if seq == 'FLAIR' else seq.lower()) + '.nii.gz')
        result = db.execute("""INSERT INTO storage_object(series_id,bucket,object_key)
            SELECT series_id,'isles-2022',%s FROM series JOIN study USING(study_id)
            WHERE external_id=%s AND sequence_type=%s""", (source.relative_to(root).as_posix(), case, seq))
        assert result.rowcount == 1
