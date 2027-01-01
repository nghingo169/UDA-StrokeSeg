"""Real loopback C-STORE with a synthetic one-instance-per-series simulator."""
import pytest
from fastapi import HTTPException
from pydicom.dataset import Dataset, FileMetaDataset
from pydicom.uid import ExplicitVRLittleEndian, generate_uid
from pynetdicom import AE, evt
from pynetdicom.sop_class import MRImageStorage
from sqlalchemy import text

from app.services.event_publisher import recent
from app.services.study_intake_service import intake_study
from app.services.inference_queue import enqueue
from apps.event_bus.workers.intake_validation_worker import reconcile_pending, route_manual_review


def test_pacs_intake_pipeline(seeded_db, tmp_path):
    uid = generate_uid()
    received = {}

    def store(event):
        ds = event.dataset
        ds.file_meta = event.file_meta
        if ds.StudyInstanceUID != uid or ds.AccessionNumber != "QA-PACS":
            return 0xC000
        ds.save_as(tmp_path / ds.SOPInstanceUID, enforce_file_format=True)
        received[ds.SeriesInstanceUID] = ds.SeriesDescription
        return 0

    ae = AE()
    ae.add_supported_context(MRImageStorage)
    ae.add_requested_context(MRImageStorage)
    server = ae.start_server(("127.0.0.1", 0), block=False, evt_handlers=[(evt.EVT_C_STORE, store)])
    try:
        peer = ae.associate("127.0.0.1", server.server_address[1])
        assert peer.is_established
        for name in ("ADC", "DWI", "FLAIR"):
            ds = Dataset()
            ds.file_meta = FileMetaDataset()
            ds.file_meta.TransferSyntaxUID = ExplicitVRLittleEndian
            ds.SOPClassUID = MRImageStorage
            ds.SOPInstanceUID = generate_uid()
            ds.StudyInstanceUID = uid
            ds.SeriesInstanceUID = generate_uid()
            ds.SeriesDescription = name
            ds.AccessionNumber = "QA-PACS"
            ds.Modality = "MR"
            ds.Rows = ds.Columns = 2
            ds.SamplesPerPixel = 1
            ds.PhotometricInterpretation = "MONOCHROME2"
            ds.BitsAllocated = ds.BitsStored = 16
            ds.HighBit = 15
            ds.PixelRepresentation = 0
            ds.PixelData = bytes(8)
            assert peer.send_c_store(ds).Status == 0
        peer.release()
    finally:
        server.shutdown()
        server.server_close()

    assert len(received) == 3
    result, created = intake_study("QA-PACS", list(received.values()), "lena.morgan")
    assert created and result["status"] == "validated"
    event = next(e for e in recent() if e["topic"] == "StudyValidated")
    assert event["payload"]["accession"] == "QA-PACS"
    assert route_manual_review(event)
    assert not route_manual_review(event)
    with seeded_db.connect() as db:
        assert db.scalar(text("SELECT status FROM study WHERE external_id='QA-PACS'")) == "AwaitingReview"
    assert recent()[0]["topic"] == "AwaitingReview"


@pytest.mark.parametrize("delayed", [True, False])
def test_validation_replay_queues_once_after_storage_arrives(seeded_db, delayed):
    args = ("QA-AUTO", ["DWI", "ADC", "FLAIR"], "lena.morgan")
    intake_study(*args)
    if delayed:
        assert route_manual_review(next(e for e in recent() if e["topic"] == "StudyValidated"))
    with seeded_db.begin() as db:
        db.execute(text("""
            UPDATE model_version SET deployment_status='IMPORTED'
            WHERE deployment_status IN ('ACTIVE','DEPLOYED')
        """))
        version = db.scalar(text("""
            WITH registered AS (INSERT INTO model(model_name) VALUES ('QA-AUTO') RETURNING model_id)
            INSERT INTO model_version(model_id,version_tag,deployment_status,hyperparameters)
            SELECT model_id,'qa','ACTIVE',jsonb_build_object('checkpoint_sha256',repeat('a',64))
            FROM registered RETURNING version_id
        """))
        db.execute(text("""
            INSERT INTO storage_object(series_id,bucket,object_key)
            SELECT series_id,'qa','qa-auto/' || sequence_type || '.nii.gz'
            FROM series JOIN study USING(study_id) WHERE external_id='QA-AUTO'
        """))
    if delayed:
        with seeded_db.begin() as db:
            db.execute(text("""
                UPDATE model_version SET hyperparameters=hyperparameters || jsonb_build_object('demo_only',true)
                WHERE version_id=:v
            """), {"v": version})
            with pytest.raises(HTTPException) as error:
                enqueue(db, args[0], version, args[2])
            assert error.value.status_code == 409
        assert reconcile_pending()["queued"] == 0
        with seeded_db.begin() as db:
            db.execute(text("""
                UPDATE model_version SET hyperparameters=hyperparameters ||
                    jsonb_build_object('retained_ids', jsonb_build_array(
                        (SELECT study_id::text FROM study WHERE external_id='QA-AUTO')))
                WHERE version_id=:v
            """), {"v": version})
        assert reconcile_pending()["queued"] == 1
        assert reconcile_pending()["queued"] == 0
        with seeded_db.begin() as db:
            assert enqueue(db, args[0], version, args[2])["status"] == "QUEUED"
    else:
        intake_study(*args)
    event = next(e for e in recent() if e["topic"] == "StudyValidated")
    assert not route_manual_review(event)
    intake_study(*args)
    with seeded_db.connect() as db:
        assert db.execute(text("""
            SELECT t.status,t.execution_status,t.execution_queue,t.version_id
            FROM inference_task t JOIN study USING(study_id) WHERE external_id='QA-AUTO'
        """)).one() == ("QUEUED", "QUEUED", "scientific-strokeseg", version)
