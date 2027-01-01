FROM python:3.12-slim
WORKDIR /worker
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONPATH=/worker/apps/server \
    UDA_RETAINED_WORKER=1 MPLBACKEND=Agg OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1

RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*
COPY apps/ai_pipeline/requirements.txt /tmp/ai-requirements.txt
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch==2.8.0+cpu \
    && pip install --no-cache-dir -r /tmp/ai-requirements.txt \
       fastapi==0.115.6 pydantic==2.10.3 pydantic-settings==2.6.1 SQLAlchemy==2.0.36 python-dotenv

COPY apps/ai_pipeline/pipeline/ apps/ai_pipeline/pipeline/
COPY apps/ai_pipeline/scientific_strokeseg/ apps/ai_pipeline/scientific_strokeseg/
COPY apps/event_bus/workers/ apps/event_bus/workers/
COPY apps/server/app/ apps/server/app/
COPY ops/scripts/demo36/scientific_batch.py ops/scripts/demo36/
COPY notes/report/model/scientific-proposed-uda-strokeseg-best.pt notes/report/model/
RUN python -c "from ops.scripts.demo36 import scientific_batch as b; from apps.event_bus.workers import inference_dispatch_worker; from apps.ai_pipeline.pipeline.cpu_stages import check; check(b.CHECKPOINT,b.SHA)"
CMD ["python", "-m", "ops.scripts.demo36.scientific_batch", "--serve"]
