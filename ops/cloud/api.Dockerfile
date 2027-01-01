FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UDA_CLOUD_API=true

RUN apt-get update \
    && apt-get install -y --no-install-recommends fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 gateway

WORKDIR /srv/apps/server
COPY apps/server/requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt

# Preserve the repository layout for the shared clinical measurements module.
COPY apps/ai_pipeline/pipeline/clinical_output.py apps/ai_pipeline/pipeline/stage7.py /srv/apps/ai_pipeline/pipeline/
COPY apps/server/app ./app

USER gateway
# Consultation broadcasts are process-local. Avoid logging WebSocket query tokens.
CMD ["sh", "-c", "exec python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 1 --no-access-log --log-level warning"]
