"""Loopback file PACS. Only the test set's registered NIfTI objects are served."""
import json, os, subprocess, time, threading, hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import httpx

class Station:
    def __init__(self, root):
        self.root=root
        self.files={}
        files=self.files
        class Archive(BaseHTTPRequestHandler):
            def do_GET(self):
                if self.path not in files:
                    self.send_error(404)
                    return
                payload=files[self.path]
                self.send_response(200)
                self.send_header('Content-Length',str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
        self.server=ThreadingHTTPServer(('127.0.0.1',0),Archive)
        threading.Thread(target=self.server.serve_forever,daemon=True).start()
        self.browser=subprocess.Popen(['node','tests/e2e/report-display.cjs'],stdin=subprocess.PIPE,
                                      stdout=subprocess.PIPE,text=True)
        assert self.browser.stdout.readline().strip()=='ready'

    def transfer(self,keys):
        self.files.clear()
        for k in keys.values():
            self.files['/'+k]=(Path('src/data/ISLES-2022')/k).read_bytes()
        self.t=time.perf_counter()
        with httpx.Client(trust_env=False) as c:
            for k in keys.values():
                dest=self.root/k
                dest.parent.mkdir(parents=True,exist_ok=True)
                data=c.get(f'http://127.0.0.1:{self.server.server_port}/'+k).raise_for_status().content
                assert data==self.files['/'+k]
                dest.write_bytes(data)
        self.receipt=time.perf_counter()

    def observe(self,case,vox,url,published):
        start=time.perf_counter()
        self.browser.stdin.write(json.dumps(dict(case=case,url=url,voxels=int(vox.sum())))+'\n')
        self.browser.stdin.flush()
        line=self.browser.stdout.readline()
        end=time.perf_counter()
        assert line,'Browser check failed'
        result=json.loads(line)
        return dict(display=result,transfer=self.receipt-self.t,receiptToDraft=published-self.receipt,
                    loginToDisplay=end-start,archiveToDisplay=end-self.t)
    def close(self):
        self.browser.stdin.close()
        self.browser.wait(timeout=20)
        self.server.shutdown()
        self.server.server_close()

