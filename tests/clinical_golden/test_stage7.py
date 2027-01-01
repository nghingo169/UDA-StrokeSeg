import hashlib
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import nibabel as nib
import numpy as np

from apps.ai_pipeline.pipeline.clinical_output import enrich, enrich_revision


class Stage7Tests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.mask = np.zeros((10, 8, 6), dtype=np.uint8)
        self.mask[1:3, 1:3, 1:3] = 1
        self.paths = []
        for name, signal in zip(("dwi", "adc", "flair"), (4, 1, 2)):
            data = np.full(self.mask.shape, 2, dtype=np.float32)
            data[self.mask > 0] = signal
            self.paths.append(self.save(name, data))
        self.mask_path = self.save("mask", self.mask)
        env = patch.dict(os.environ, UDA_ATLAS_ROOT="", UDA_REGISTERED_ATLAS_DIR="")
        env.start()
        self.addCleanup(env.stop)

    def save(self, name, data, affine=None):
        path = self.root / (name + ".nii.gz")
        nib.save(nib.Nifti1Image(data, np.eye(4) if affine is None else affine), path)
        return path

    def result(self):
        return enrich(self.mask_path, dict(lesion_voxels=8, lesion_volume_ml=.008, cluster_count=1),
                      source_paths=self.paths)

    def test_paired_ratios_are_not_diagnoses(self):
        result = self.result()
        auto = result["automated_measurements"]
        self.assertEqual([v["ratio"] for v in auto["signals"].values()], [2., .5, 1.])
        self.assertEqual(auto["mismatch_review"], "dwi_higher_adc_lower_flair_not_higher")
        self.assertNotIn("dwi_flair_mismatch", auto)
        self.assertIn("Confirm visually", result["suggested_text"])
        self.assertEqual(result["vascular_territory"], "Undetermined")

    def test_native_atlas_is_bound_to_input_bytes(self):
        os.environ["UDA_REGISTERED_ATLAS_DIR"] = str(self.root)
        self.save("wrong_case", self.mask * 7)
        self.assertEqual(self.result()["vascular_territory"], "Undetermined")
        key = hashlib.sha256(self.paths[0].read_bytes()).hexdigest()
        self.save(key, self.mask * 7)
        self.assertEqual(self.result()["vascular_territory"], "MCA")
        affine = np.eye(4)
        affine[0, 3] = 1
        self.save(key, self.mask * 7, affine)
        self.assertEqual(self.result()["vascular_territory"], "Undetermined")

    def test_revised_mask_remeasured_in_native_orientation(self):
        def revised(mask):
            return enrich_revision(mask[:, ::-1, :].tobytes(order="F"), mask.shape, np.eye(4),
                                   dict(foreground_voxels=8, volume_ml=.008, clusters=1),
                                   source_paths=self.paths)["automated_measurements"]
        self.assertEqual(revised(self.mask)["signals"]["adc"]["ratio"], .5)
        self.assertEqual(revised(self.mask[::-1])["signals"]["adc"]["ratio"], 2.)

    def test_flair_out_of_field_has_no_mismatch(self):
        affine = np.eye(4)
        affine[0, 3] = 100
        self.save("flair", self.mask, affine)
        auto = self.result()["automated_measurements"]
        self.assertNotIn("ratio", auto["signals"]["flair"])
        self.assertNotIn("mismatch_review", auto)

    def test_wrong_dwi_grid_fails_closed(self):
        self.save("dwi", self.mask, np.diag([2., 1., 1., 1.]))
        auto = self.result()["automated_measurements"]
        self.assertEqual(auto["status"], "dwi_grid_mismatch")
        self.assertNotIn("signals", auto)
