"""Offline checks for the retained worker. No database or storage access."""
import hashlib
import json
import unittest
from unittest.mock import Mock, patch

from ops.scripts.demo36 import scientific_batch as batch


class RetainedWorkerTest(unittest.TestCase):
    def setUp(self):
        ids = [f"study-{i:02}" for i in range(60)]
        self.rows = [
            dict(study_id=sid, sequence_type=modality, file_hash="original")
            for sid in ids for modality in ("ADC", "DWI", "FLAIR")
        ]
        self.params = dict(checkpoint_sha256=batch.SHA, demo_only=True, retained_ids=ids)
        self.db = Mock()
        self.db.execute.return_value.fetchall.side_effect = [
            [dict(version_id="v1", hyperparameters=self.params)],
            list(reversed(self.rows)),
        ]
        digest = hashlib.sha256(json.dumps(self.rows, sort_keys=True).encode()).hexdigest()
        guard = patch.object(batch, "SOURCE_SHA", digest)
        guard.start()
        self.addCleanup(guard.stop)

    def test_exact_manifest_in_any_order(self):
        self.assertEqual(batch.validate_deployment(self.db), ("v1", self.rows))

    def test_same_size_changed_manifest_rejected(self):
        self.rows[-1]["file_hash"] = "changed"
        with self.assertRaisesRegex(RuntimeError, "manifest"):
            batch.validate_deployment(self.db)

    def test_changed_allowlist_rejected(self):
        self.params["retained_ids"][-1] = "another-study"
        with self.assertRaisesRegex(RuntimeError, "Cohort"):
            batch.validate_deployment(self.db)

    def test_wrong_checkpoint_rejected(self):
        self.params["checkpoint_sha256"] = "other"
        with self.assertRaisesRegex(RuntimeError, "deployment"):
            batch.validate_deployment(self.db)

    def test_version_change_rejected(self):
        with self.assertRaisesRegex(RuntimeError, "deployment"):
            batch.validate_deployment(self.db, "v0")

    def test_storage_origin_checked_before_upload(self):
        with patch.object(batch, "BASE", "https://unrelated.example/storage/v1/object/public/isles-2022"):
            with self.assertRaisesRegex(RuntimeError, "bucket"):
                batch.validate_bucket()
