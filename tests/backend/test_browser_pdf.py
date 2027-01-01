"""Opt-in Chrome check with the isolated demo36 PostgreSQL fixture and real HTTP."""
import os
import subprocess
import threading
import time

import pytest
import uvicorn


@pytest.mark.skipif(os.getenv("UDA_PDF_BROWSER") != "1", reason="requires local Vite on 5219 proxying 18091")
def test_download_signed_version(demo36):
    from app.main import app
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=18091, log_level="warning"))
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    try:
        for _ in range(150):
            if server.started:
                break
            time.sleep(0.1)
        assert server.started
        subprocess.run(["node", "tests/e2e/pdf-browser.cjs"], timeout=100, check=True)
    finally:
        server.should_exit = True
        thread.join(10)
