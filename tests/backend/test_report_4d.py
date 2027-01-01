"""Run with PYTHONPATH=apps/server python -m unittest discover -s tests/backend -p test_report_4d.py."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

import nibabel as nib
import numpy as np

from app.services.report_images import render_slices
from app.services.report_pdf import render_report
from app.services.report_sections import review_gaps, sections

RELEASE = dict(id="STU-2026-0036", report_version=5, signer="Demo reader", signed="2026-12-26 12:14", demo=True)


def phantom(root):
    # Abstract geometry only. No patient data.
    y, x = np.mgrid[:100,:100]
    masks = np.zeros((4,100,100), dtype=np.uint8)
    masks[1,42:56,63:74] = 1
    masks[2,44:52,64:73] = 1
    sources = []
    for i, name in enumerate(["DWI","ADC","FLAIR"]):
        plane = np.maximum(0, 1 - ((x-50)**2/1800 + (y-50)**2/2100))
        field = np.stack([plane*(1+i) + mask*(0.5 if i!=1 else -0.5) for mask in masks])
        path = root/(name+".nii.gz")
        nib.save(nib.Nifti1Image(field.transpose(2,1,0)[:,::-1], np.eye(4)), path)
        sources.append(dict(modality=name, file_hash=sha256(path.read_bytes()).hexdigest(),
                            object_key=path, storage_object_id=str(i)))
    snap = dict(signed_mask_grid=dict(affine=np.eye(4).ravel().tolist(),storage_object_id="0",
                                     file_hash=sources[0]["file_hash"]),
                mask_dimensions=(100,100,4), mask_voxel_spacing_mm=(1,1,1),final_mask_data=masks.tobytes())
    return sources, snap


class ReportTests(TestCase):
    def test_snapshot_only(self):
        self.assertEqual(sections("Unstructured <note>")["Findings"],"Unstructured <note>")
        self.assertFalse(sections("Findings: Test")["Impression"])
        self.assertEqual(sections("Impression: A\nImpression: B")["Impression"],"A\nB")
        self.assertIn("verify",review_gaps("Findings: Brainstem: Not read.")["Detection"])
        self.assertIn("not documented",review_gaps(None)["Decision"])

    def test_images(self):
        with TemporaryDirectory() as tmp, patch("app.services.report_images.local_isles_file",side_effect=lambda key:key):
            rows, snap = phantom(Path(tmp))
            images = render_slices(rows,snap)
            self.assertEqual(len(images),4)
            self.assertEqual(images["DWI"]["slice"],2)
            self.assertEqual(images["Second DWI"]["slice"],3)
            pdf = render_report(dict(RELEASE,document={"images":images}))
            self.assertIn(b"/Subtype /Image",pdf)
            rows[0]["file_hash"]="changed"
            self.assertEqual(render_slices(rows,snap),{})
            self.assertEqual(render_slices([],snap),{})

    def test_long_and_legacy(self):
        for note in ["", "Findings: Trần <test> & text\n" + "• Long description.\n"*180]:
            report = dict(RELEASE,clinical_note=note)
            pdf = render_report(report)
            self.assertTrue(pdf.startswith(b"%PDF-"))
            self.assertEqual(pdf,render_report(report))
