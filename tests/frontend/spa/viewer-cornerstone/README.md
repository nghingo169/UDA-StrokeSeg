# Viewer Cornerstone · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-VIEW

P0 · BVA · Not run · UC-04, UC-05, UC-06

**Setup and procedure** — On image A visit slices 1 and 64, scroll beyond each end, switch DWI/ADC/FLAIR, change window and toggle overlay twice. Check endpoint clamping, alignment at the marked voxel, labels and unchanged raw pixels.

**Expected results**

- **FR-22** — The system shall overlay the AI mask on the series when the radiologist turns on the AI result.
- **FR-23** — The system shall display, with every AI result, the lesion measurements and the model and mask versions.
- **FR-24** — The system shall state on every result view, whether awaiting review or signed-off, that the AI output is decision-support information and not an autonomous clinical diagnosis or treatment recommendation.
- **FR-42** — The system shall allow the radiologist, in an open study, to switch between the DWI, ADC, and FLAIR series, scroll through slices, zoom, pan, change window/level, and reset the view to the default, without saving the display settings with the study.
