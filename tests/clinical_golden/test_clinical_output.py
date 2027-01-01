import re
import tempfile
import unittest
from pathlib import Path

import nibabel as nib
import numpy as np

from apps.ai_pipeline.pipeline.clinical_output import enrich, enrich_revision


class ClinicalOutputTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "mask.nii.gz"
        self.mask = np.zeros((10, 8, 6), dtype=np.uint8)
        self.affine = np.diag([2., 3., 4., 1.])

    def measure(self, clusters=1, atlas=None):
        nib.save(nib.Nifti1Image(self.mask, self.affine), self.path)
        n = int(self.mask.sum())
        metrics = dict(lesion_voxels=n, lesion_volume_ml=n * .024, cluster_count=clusters)
        return enrich(self.path, metrics, registered_atlas_path=atlas)

    def test_block_at_edge_and_report(self):
        self.mask[:2, :2, :2] = 1
        data = self.measure()
        self.assertEqual(data, self.measure())
        self.assertEqual(data["laterality"], "Left hemisphere")
        self.assertEqual(data["vascular_territory"], "Undetermined")
        self.assertAlmostEqual(data["diameter_mm"], np.sqrt(116), places=5)
        self.assertEqual(data["surface_area_mm2"], 208)
        draft = data["suggested_text"]
        self.assertIn("0.192 mL", draft)
        self.assertEqual(re.findall(r"^([A-Z]\w+):", draft, re.M),
                         ["Technique", "Findings", "Impression", "Recommendation"])
        findings = draft.split("Findings:\n")[1].split("\nImpression:")[0]
        self.assertEqual(re.findall(r"^• ([^:\n]+):", findings, re.M),
                         ["Diffusion", "FLAIR", "Core & score", "Hemorrhage",
                          "Mass effect", "Vessels", "Other findings"])

    def test_reversed_axis_and_separate_foci(self):
        self.affine[[0, 1]] = self.affine[[1, 0]]
        self.affine[0, 1] *= -1
        self.mask[0, 0, 0] = 1
        self.assertEqual(self.measure()["laterality"], "Right hemisphere")
        self.mask[0, -1, 0] = 1
        data = self.measure(2)
        self.assertEqual(data["laterality"], "Bilateral")
        self.assertAlmostEqual(data["diameter_mm"], np.sqrt(29), places=5)
        self.assertEqual(data["surface_area_mm2"], 104)

    def test_empty(self):
        data = self.measure(0)
        self.assertEqual(data["laterality"], "Undetermined")
        self.assertEqual(data["surface_area_mm2"], 0)
        self.assertEqual(data["diameter_mm"], 0)
        self.assertIn("No lesion segmented", data["suggested_text"])

    def test_atlas_requires_native_grid(self):
        self.mask[4, 3, 2] = 1
        atlas = self.path.with_name("atlas.nii.gz")
        nib.save(nib.Nifti1Image(self.mask * 7, self.affine), atlas)
        self.assertEqual(self.measure(atlas=atlas)["vascular_territory"], "MCA")
        self.affine[2, 3] += 12
        self.assertEqual(self.measure(atlas=atlas)["vascular_territory"], "Undetermined")

    def test_reject_nonbinary(self):
        self.mask[1, 2, 3] = 2
        with self.assertRaises(ValueError):
            self.measure()

    def test_brush_order_and_revised_technique(self):
        self.affine[[0, 1]] = self.affine[[1, 0]]
        self.mask[8:, 0, 0] = 1
        display = self.mask[:, ::-1, :]
        metrics = enrich_revision(display.tobytes(order="F"), self.mask.shape, self.affine,
                                  {"volume_ml": .048, "foreground_voxels": 2, "clusters": 1})
        expected = self.measure()
        for key in ("laterality", "diameter_mm", "surface_area_mm2", "lesion_volume_ml"):
            self.assertEqual(metrics[key], expected[key])
        self.assertIn("Human-revised", metrics["suggested_text"])
        self.assertIn("0.048 mL", metrics["suggested_text"])
