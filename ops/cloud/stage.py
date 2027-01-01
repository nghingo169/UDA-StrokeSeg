"""Build clean Railway upload contexts from the repo root. No dotenv files or datasets."""
from pathlib import Path
from shutil import copyfile
import sys


def stage(service):
    if service not in ('api','worker'):
        raise ValueError(service)
    out = Path('.cache/cloud-release') / service
    paths = [Path('ops/cloud') / (service+'.Dockerfile')]
    dirs = ['apps/server/app']
    if service == 'api':
        paths.extend(map(Path, ('apps/server/requirements.txt','apps/ai_pipeline/pipeline/clinical_output.py',
                                'apps/ai_pipeline/pipeline/stage7.py')))
    else:
        dirs.extend(['apps/ai_pipeline/pipeline','apps/ai_pipeline/scientific_strokeseg','apps/event_bus/workers'])
        paths.extend(map(Path, ('apps/ai_pipeline/requirements.txt','ops/scripts/demo36/scientific_batch.py',
                                'notes/report/model/scientific-proposed-uda-strokeseg-best.pt')))
    for root in dirs:
        paths.extend(p for p in Path(root).rglob('*.py') if 'migrations' not in p.parts)
    for source in paths:
        dest = out / source
        dest.parent.mkdir(parents=True, exist_ok=True)
        copyfile(source, dest)
    copyfile(service+'.railway.json',out/'railway.json')
    copyfile(paths[0],out/'Dockerfile')
    unexpected = [p for p in out.rglob('*') if p.is_file() and p.relative_to(out) not in paths+[Path('railway.json'),Path('Dockerfile')]]
    if unexpected:
        raise RuntimeError('Unexpected files in staging directory')
    print(service,len(paths)+2,'files')


if __name__=='__main__':
    stage(sys.argv[1])
