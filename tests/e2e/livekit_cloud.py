"""Exercise a disposable room with generated video. Use --local for a loopback server."""
import asyncio
import json
import os
import subprocess
import sys
from types import SimpleNamespace
from uuid import uuid4

sys.path.insert(0, 'apps/server')
local = '--local' in sys.argv
os.environ['UDA_CLOUD_API'] = 'false' if local else 'true'
from app.core.config import settings
from app.services.livekit_room import issue_token, close_room

if local:
    from urllib.parse import urlsplit
    if urlsplit(settings.livekit_url).hostname != '127.0.0.1':
        raise ValueError('Set UDA_LOCAL_LIVEKIT_URL to a loopback LiveKit instance')

room = 'probe-' + uuid4().hex
users = [SimpleNamespace(username='probe'+str(i), display_name='Probe '+str(i)) for i in range(2)]
payloads = [issue_token(room, u, i == 0) for i,u in enumerate(users)]
assert all(payloads)
try:
    script = 'sketch-roles' if os.getenv('LIVE_DEVICE_TEST') == '1' else 'livekit_cloud'
    subprocess.run(['node', f'tests/e2e/{script}.cjs'], input=json.dumps(payloads).encode(),
                   check=True,timeout=100)
finally:
    asyncio.run(close_room(room))
