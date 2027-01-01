# Current workspace baseline

Playwright Chromium, fixed 26 December 2026 service fixtures. Counts are occurrences across captures, including repeated shared elements. Loading and error are service conditions. A screen may handle them identically. Empty means the fixture’s empty dataset. One and many modify identifiable collections only.

812 attempts, 0 capture failures, 75071 errors (includes failed captures), 1913 warnings.

## Highest error counts

Ranked by total errors. Each link opens the highest-count successful capture for that screen.

1. [hod-cases • 1280x720 • many](../artifacts/ui/hod-cases/1280x720-many.png) — 5472
2. [radiologist-worklist • 1024x768 • many](../artifacts/ui/radiologist-worklist/1024x768-many.png) — 4394
3. [hod-schedule • 1280x720 • many](../artifacts/ui/hod-schedule/1280x720-many.png) — 3551
4. [radiologist-home • 1024x768 • many](../artifacts/ui/radiologist-home/1024x768-many.png) — 3383
5. [radiologist-schedule • 1024x768 • many](../artifacts/ui/radiologist-schedule/1024x768-many.png) — 3381
6. [hod-home • 1280x720 • many](../artifacts/ui/hod-home/1280x720-many.png) — 3075
7. [physician-worklist • 390x844 • many](../artifacts/ui/physician-worklist/390x844-many.png) — 2996
8. [hod-doctors • 1280x720 • default](../artifacts/ui/hod-doctors/1280x720-default.png) — 2921
9. [radiologist-reports • 1024x768 • many](../artifacts/ui/radiologist-reports/1024x768-many.png) — 2810
10. [physician-consultation • 1440x900 • many](../artifacts/ui/physician-consultation/1440x900-many.png) — 2734

## Route and rule counts

| Route | Errors | Warnings | Failed captures | Severity and rule |
|---|---:|---:|---:|---|
| hod-cases | 5472 | 66 | 0 | ERROR token-borderRightColor × 404, ERROR type × 1414, ERROR scale-X × 68, ERROR token-backgroundColor × 397, ERROR token-borderLeftColor × 384, ERROR token-borderTopColor × 405, ERROR token-borderBottomColor × 1552, ERROR token-color × 337, ERROR uneven-Y × 41, ERROR control × 370, ERROR edge × 28, ERROR scale-Y × 20, ERROR radius × 16, WARN inverted-Y × 49, ERROR overlap × 6, WARN inverted-X × 17, ERROR target × 30 |
| radiologist-worklist | 4394 | 60 | 0 | ERROR token-borderRightColor × 401, ERROR type × 378, ERROR scale-X × 58, ERROR token-backgroundColor × 506, ERROR token-borderLeftColor × 373, ERROR token-borderTopColor × 394, ERROR token-borderBottomColor × 913, ERROR token-color × 577, ERROR uneven-Y × 21, ERROR control × 342, ERROR radius × 68, ERROR numerals × 192, ERROR edge × 42, WARN inverted-Y × 49, ERROR scale-Y × 14, ERROR target × 74, WARN inverted-X × 11, ERROR viewport × 40, ERROR alignment-X × 1 |
| hod-schedule | 3551 | 70 | 0 | ERROR token-borderRightColor × 228, ERROR type × 450, ERROR scale-X × 84, ERROR token-color × 317, ERROR token-backgroundColor × 177, ERROR token-borderLeftColor × 214, ERROR token-borderTopColor × 235, ERROR token-borderBottomColor × 316, ERROR uneven-Y × 21, ERROR control × 370, ERROR edge × 28, ERROR scale-Y × 44, ERROR radius × 44, WARN inverted-Y × 53, ERROR uneven-X × 16, ERROR numerals × 252, ERROR overlap × 617, ERROR covered × 111, WARN inverted-X × 17, ERROR target × 27 |
| radiologist-home | 3383 | 60 | 0 | ERROR token-borderRightColor × 393, ERROR type × 534, ERROR token-backgroundColor × 386, ERROR token-borderLeftColor × 365, ERROR token-borderTopColor × 386, ERROR token-borderBottomColor × 437, ERROR scale-X × 58, ERROR token-color × 413, ERROR uneven-Y × 21, ERROR control × 194, ERROR radius × 140, WARN inverted-Y × 49, ERROR edge × 14, ERROR scale-Y × 14, ERROR target × 28, WARN inverted-X × 11 |
| radiologist-schedule | 3381 | 60 | 0 | ERROR token-borderRightColor × 201, ERROR type × 226, ERROR scale-X × 44, ERROR token-color × 93, ERROR token-backgroundColor × 278, ERROR token-borderLeftColor × 173, ERROR token-borderTopColor × 194, ERROR token-borderBottomColor × 173, ERROR uneven-Y × 21, ERROR control × 366, ERROR numerals × 1148, WARN inverted-Y × 49, ERROR overlap × 398, ERROR edge × 14, ERROR target × 46, WARN inverted-X × 11, ERROR viewport × 5, ERROR alignment-X × 1 |
| hod-home | 3075 | 76 | 0 | ERROR token-borderRightColor × 364, ERROR type × 502, ERROR token-backgroundColor × 357, ERROR token-borderLeftColor × 336, ERROR token-borderTopColor × 357, ERROR token-borderBottomColor × 376, ERROR scale-X × 78, ERROR token-color × 317, ERROR uneven-Y × 41, ERROR control × 186, ERROR edge × 28, ERROR scale-Y × 25, ERROR radius × 100, WARN inverted-Y × 59, ERROR overlap × 6, WARN inverted-X × 17, ERROR target × 2 |
| physician-worklist | 2996 | 87 | 0 | ERROR token-borderRightColor × 336, ERROR type × 670, ERROR token-backgroundColor × 109, ERROR token-borderLeftColor × 308, ERROR token-borderTopColor × 329, ERROR token-borderBottomColor × 308, ERROR uneven-Y × 21, ERROR control × 597, ERROR token-color × 81, ERROR edge × 28, WARN inverted-Y × 72, ERROR scale-X × 60, ERROR scale-Y × 24, ERROR target × 125, WARN inverted-X × 15 |
| hod-doctors | 2921 | 66 | 0 | ERROR token-borderRightColor × 244, ERROR type × 522, ERROR token-backgroundColor × 257, ERROR token-borderLeftColor × 226, ERROR token-borderTopColor × 247, ERROR token-borderBottomColor × 536, ERROR scale-X × 68, ERROR token-color × 465, ERROR uneven-Y × 41, ERROR control × 214, ERROR edge × 28, WARN inverted-Y × 49, ERROR scale-Y × 20, ERROR radius × 32, ERROR overlap × 6, WARN inverted-X × 17, ERROR target × 15 |
| radiologist-reports | 2810 | 60 | 0 | ERROR token-borderRightColor × 269, ERROR type × 518, ERROR scale-X × 68, ERROR token-color × 321, ERROR token-backgroundColor × 278, ERROR token-borderLeftColor × 241, ERROR token-borderTopColor × 294, ERROR token-borderBottomColor × 357, ERROR uneven-Y × 21, ERROR control × 318, WARN inverted-Y × 49, ERROR radius × 4, ERROR edge × 14, ERROR scale-Y × 12, ERROR target × 41, WARN inverted-X × 11, ERROR viewport × 16, ERROR alignment-X × 1, ERROR overlap × 37 |
| physician-consultation | 2734 | 76 | 0 | ERROR token-borderRightColor × 272, ERROR type × 426, ERROR token-backgroundColor × 129, ERROR token-borderLeftColor × 244, ERROR token-borderTopColor × 265, ERROR token-borderBottomColor × 244, ERROR uneven-Y × 53, ERROR control × 362, ERROR token-color × 81, ERROR edge × 28, WARN inverted-Y × 61, ERROR numerals × 432, ERROR scale-X × 140, ERROR scale-Y × 33, ERROR panel-width × 16, ERROR panel-scroll × 8, ERROR target × 1, WARN inverted-X × 15 |
| physician-schedule | 2634 | 88 | 0 | ERROR token-borderRightColor × 172, ERROR type × 186, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 144, ERROR token-borderTopColor × 165, ERROR token-borderBottomColor × 144, ERROR uneven-Y × 21, ERROR control × 340, ERROR token-color × 81, ERROR edge × 28, WARN inverted-Y × 73, ERROR scale-Y × 46, ERROR scale-X × 76, ERROR uneven-X × 16, ERROR numerals × 168, ERROR overlap × 806, ERROR covered × 120, ERROR target × 48, WARN inverted-X × 15 |
| hod-assignment | 2494 | 66 | 0 | ERROR token-borderRightColor × 224, ERROR type × 434, ERROR token-backgroundColor × 273, ERROR token-borderLeftColor × 206, ERROR token-borderTopColor × 227, ERROR token-borderBottomColor × 312, ERROR scale-X × 68, ERROR token-color × 333, ERROR uneven-Y × 41, ERROR control × 226, ERROR edge × 28, WARN inverted-Y × 49, ERROR scale-Y × 20, ERROR radius × 80, ERROR overlap × 6, WARN inverted-X × 17, ERROR target × 16 |
| hod-consultation | 2224 | 86 | 0 | ERROR token-borderRightColor × 196, ERROR type × 482, ERROR scale-X × 148, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 168, ERROR token-borderTopColor × 189, ERROR token-borderBottomColor × 168, ERROR token-color × 89, ERROR uneven-Y × 53, ERROR control × 202, WARN inverted-Y × 69, ERROR panel-width × 20, ERROR numerals × 404, ERROR scale-Y × 16, ERROR overlap × 6, ERROR panel-scroll × 10, WARN inverted-X × 17 |
| hod-dashboard | 2217 | 66 | 0 | ERROR token-borderRightColor × 248, ERROR type × 434, ERROR token-backgroundColor × 241, ERROR token-borderLeftColor × 220, ERROR token-borderTopColor × 241, ERROR token-borderBottomColor × 220, ERROR scale-X × 84, ERROR token-color × 233, ERROR uneven-Y × 41, ERROR control × 170, ERROR edge × 28, ERROR scale-Y × 20, ERROR numerals × 24, WARN inverted-Y × 49, ERROR overlap × 6, WARN inverted-X × 17, ERROR target × 7 |
| radiologist-consultation | 2193 | 72 | 0 | ERROR token-borderRightColor × 205, ERROR type × 458, ERROR scale-X × 124, ERROR token-color × 65, ERROR token-backgroundColor × 82, ERROR token-borderLeftColor × 177, ERROR token-borderTopColor × 198, ERROR token-borderBottomColor × 177, ERROR uneven-Y × 53, ERROR control × 190, ERROR numerals × 404, ERROR scale-Y × 16, WARN inverted-Y × 61, ERROR panel-width × 20, ERROR edge × 14, ERROR panel-scroll × 10, WARN inverted-X × 11 |
| physician-home | 2009 | 84 | 0 | ERROR token-borderRightColor × 276, ERROR type × 290, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 248, ERROR token-borderTopColor × 269, ERROR token-borderBottomColor × 248, ERROR uneven-Y × 21, ERROR control × 268, ERROR token-color × 81, ERROR edge × 28, WARN inverted-Y × 69, ERROR scale-X × 108, ERROR scale-Y × 60, ERROR target × 39, WARN inverted-X × 15 |
| physician-cases | 1939 | 82 | 0 | ERROR token-borderRightColor × 208, ERROR type × 466, ERROR token-backgroundColor × 109, ERROR token-borderLeftColor × 180, ERROR token-borderTopColor × 201, ERROR token-borderBottomColor × 180, ERROR uneven-Y × 21, ERROR control × 349, ERROR token-color × 81, ERROR edge × 28, WARN inverted-Y × 67, ERROR scale-X × 60, ERROR scale-Y × 24, ERROR target × 30, WARN inverted-X × 15, ERROR overlap × 2 |
| it-ops | 1188 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 246, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR scale-X × 64, ERROR token-color × 37, ERROR uneven-Y × 45, ERROR control × 166, ERROR edge × 28, ERROR scale-Y × 24, ERROR numerals × 248, WARN inverted-Y × 49, WARN inverted-X × 4 |
| it-accounts | 1124 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 390, ERROR scale-X × 16, ERROR token-backgroundColor × 89, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR token-color × 37, ERROR uneven-Y × 21, ERROR control × 237, ERROR edge × 28, ERROR scale-Y × 20, WARN inverted-Y × 49, ERROR target × 29, WARN inverted-X × 4 |
| it-models | 1088 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 356, ERROR scale-X × 16, ERROR token-color × 37, ERROR token-backgroundColor × 89, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR uneven-Y × 21, ERROR control × 187, ERROR edge × 28, ERROR scale-Y × 20, ERROR numerals × 56, WARN inverted-Y × 49, ERROR target × 21, WARN inverted-X × 4 |
| it-quarantine | 1031 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 340, ERROR scale-X × 16, ERROR token-color × 37, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR uneven-Y × 41, ERROR control × 103, ERROR edge × 28, ERROR scale-Y × 20, ERROR numerals × 116, WARN inverted-Y × 49, WARN inverted-X × 4 |
| it-home | 867 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 166, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR scale-X × 16, ERROR token-color × 37, ERROR uneven-Y × 21, ERROR control × 118, ERROR edge × 28, ERROR scale-Y × 27, ERROR numerals × 124, WARN inverted-Y × 49, WARN inverted-X × 4 |
| hod-finalize | 834 | 17 | 0 | ERROR uneven-X × 7, ERROR scale-X × 37, ERROR numerals × 24, ERROR type × 195, ERROR uneven-Y × 8, ERROR scale-Y × 22, ERROR token-borderRightColor × 80, ERROR token-backgroundColor × 32, ERROR token-borderLeftColor × 76, ERROR token-borderTopColor × 80, ERROR token-borderBottomColor × 80, ERROR control × 120, ERROR token-color × 24, ERROR radius × 4, ERROR container-clip-X × 3, ERROR grid-width × 5, WARN inverted-Y × 16, ERROR panel-width × 4, ERROR scroll-lock × 2, ERROR target × 31, WARN inverted-X × 1 |
| radiologist-sign-off | 830 | 0 | 0 | ERROR uneven-X × 7, ERROR scale-X × 31, ERROR token-borderBottomColor × 80, ERROR type × 304, ERROR token-borderLeftColor × 36, ERROR token-borderRightColor × 32, ERROR token-borderTopColor × 36, ERROR control × 112, ERROR numerals × 24, ERROR text-clip × 8, ERROR token-color × 84, ERROR edge × 4, ERROR token-backgroundColor × 16, ERROR overlap × 32, ERROR focus-ring × 2, ERROR scroll-lock × 2, ERROR layout-shift × 1, ERROR target × 18, ERROR scale-Y × 1 |
| hod-external | 824 | 5 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 24, ERROR type × 247, ERROR uneven-Y × 12, ERROR scale-Y × 10, ERROR token-borderRightColor × 80, ERROR token-backgroundColor × 20, ERROR token-borderLeftColor × 76, ERROR token-borderTopColor × 80, ERROR token-borderBottomColor × 80, ERROR control × 98, ERROR token-color × 24, ERROR radius × 4, ERROR container-clip-X × 3, ERROR backdrop × 4, ERROR panel-width × 4, ERROR focus-trap × 4, ERROR scroll-lock × 2, ERROR target × 27, ERROR grid-width × 1, WARN inverted-Y × 4, WARN inverted-X × 1 |
| hod-secretary | 821 | 5 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 24, ERROR type × 243, ERROR uneven-Y × 12, ERROR scale-Y × 14, ERROR token-borderRightColor × 80, ERROR token-backgroundColor × 16, ERROR token-borderLeftColor × 76, ERROR token-borderTopColor × 80, ERROR token-borderBottomColor × 80, ERROR control × 97, ERROR token-color × 24, ERROR radius × 4, ERROR container-clip-X × 3, ERROR backdrop × 4, ERROR panel-width × 4, ERROR focus-trap × 4, ERROR scroll-lock × 2, ERROR layout-shift × 3, ERROR target × 26, ERROR grid-width × 1, WARN inverted-Y × 4, WARN inverted-X × 1 |
| hod-invite | 815 | 5 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 24, ERROR type × 243, ERROR uneven-Y × 12, ERROR scale-Y × 10, ERROR token-borderRightColor × 80, ERROR token-backgroundColor × 16, ERROR token-borderLeftColor × 76, ERROR token-borderTopColor × 80, ERROR token-borderBottomColor × 80, ERROR control × 99, ERROR token-color × 24, ERROR radius × 4, ERROR container-clip-X × 3, ERROR backdrop × 4, ERROR panel-width × 4, ERROR focus-trap × 4, ERROR scroll-lock × 2, ERROR target × 25, ERROR grid-width × 1, WARN inverted-Y × 4, WARN inverted-X × 1 |
| it-audit | 811 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 226, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR uneven-Y × 21, ERROR control × 118, ERROR token-color × 37, ERROR edge × 28, WARN inverted-Y × 49, ERROR scale-X × 16, ERROR scale-Y × 20, ERROR target × 15, WARN inverted-X × 4 |
| hod-decision | 739 | 13 | 0 | ERROR uneven-X × 7, ERROR scale-X × 37, ERROR numerals × 22, ERROR type × 179, ERROR uneven-Y × 4, ERROR scale-Y × 14, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 20, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 102, ERROR radius × 4, ERROR container-clip-X × 3, ERROR grid-width × 5, WARN inverted-Y × 12, ERROR panel-width × 4, ERROR focus-ring × 1, ERROR token-color × 12, ERROR overlap × 6, ERROR target × 27, WARN inverted-X × 1 |
| hod-reassign | 734 | 10 | 0 | ERROR token-borderRightColor × 58, ERROR type × 134, ERROR scale-X × 12, ERROR token-backgroundColor × 57, ERROR token-borderLeftColor × 56, ERROR token-borderTopColor × 59, ERROR token-borderBottomColor × 138, ERROR token-color × 71, ERROR uneven-Y × 7, ERROR control × 54, ERROR edge × 4, ERROR scale-Y × 8, ERROR radius × 4, ERROR numerals × 4, WARN inverted-Y × 7, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR focus-trap × 4, ERROR layout-shift × 5, ERROR viewport × 40, ERROR alignment-X × 1, ERROR target × 9, ERROR container-clip-Y × 1, WARN inverted-X × 3 |
| hod-people | 719 | 5 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 22, ERROR type × 219, ERROR uneven-Y × 8, ERROR scale-Y × 10, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 12, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 82, ERROR radius × 4, ERROR container-clip-X × 3, ERROR panel-width × 4, ERROR token-color × 12, ERROR target × 22, ERROR grid-width × 1, WARN inverted-Y × 4, WARN inverted-X × 1, ERROR overlap × 4 |
| radiologist-decision | 719 | 6 | 0 | ERROR uneven-X × 6, ERROR scale-X × 36, ERROR numerals × 22, ERROR type × 171, ERROR uneven-Y × 4, ERROR scale-Y × 14, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 16, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 98, ERROR radius × 4, ERROR container-clip-X × 3, ERROR grid-width × 4, ERROR panel-width × 4, ERROR focus-ring × 3, ERROR token-color × 12, WARN inverted-Y × 5, ERROR target × 26, WARN inverted-X × 1, ERROR overlap × 4 |
| it-schedule | 701 | 53 | 0 | ERROR token-borderRightColor × 80, ERROR type × 146, ERROR token-backgroundColor × 73, ERROR token-borderLeftColor × 52, ERROR token-borderTopColor × 73, ERROR token-borderBottomColor × 52, ERROR uneven-Y × 21, ERROR control × 103, ERROR token-color × 37, ERROR edge × 28, WARN inverted-Y × 49, ERROR scale-X × 16, ERROR scale-Y × 20, WARN inverted-X × 4 |
| radiologist-opinions | 698 | 14 | 0 | ERROR uneven-X × 6, ERROR scale-X × 16, ERROR numerals × 23, ERROR type × 177, ERROR uneven-Y × 12, ERROR scale-Y × 14, ERROR token-borderRightColor × 77, ERROR token-backgroundColor × 16, ERROR token-borderLeftColor × 73, ERROR token-borderTopColor × 77, ERROR token-borderBottomColor × 77, ERROR control × 77, ERROR token-color × 18, ERROR radius × 4, ERROR container-clip-X × 3, WARN inverted-Y × 13, ERROR panel-width × 4, ERROR target × 20, WARN inverted-X × 1, ERROR overlap × 4 |
| radiologist-reading-station | 694 | 0 | 0 | ERROR uneven-X × 7, ERROR scale-X × 31, ERROR token-borderBottomColor × 60, ERROR type × 260, ERROR token-borderLeftColor × 32, ERROR token-borderRightColor × 28, ERROR token-borderTopColor × 32, ERROR control × 92, ERROR numerals × 8, ERROR text-clip × 8, ERROR token-color × 68, ERROR edge × 4, ERROR token-backgroundColor × 8, ERROR overlap × 40, ERROR target × 15, ERROR scale-Y × 1 |
| radiologist-people | 685 | 6 | 0 | ERROR uneven-X × 6, ERROR scale-X × 16, ERROR numerals × 22, ERROR type × 203, ERROR uneven-Y × 8, ERROR scale-Y × 10, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 12, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 70, ERROR radius × 4, ERROR container-clip-X × 3, ERROR panel-width × 4, ERROR token-color × 12, WARN inverted-Y × 5, ERROR target × 19, WARN inverted-X × 1, ERROR overlap × 4 |
| hod-opinions | 683 | 13 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 22, ERROR type × 175, ERROR uneven-Y × 12, ERROR scale-Y × 14, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 20, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 75, ERROR radius × 4, ERROR container-clip-X × 3, WARN inverted-Y × 12, ERROR panel-width × 4, ERROR token-color × 12, ERROR target × 21, ERROR grid-width × 1, WARN inverted-X × 1, ERROR overlap × 4 |
| hod-end | 652 | 5 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 22, ERROR type × 163, ERROR uneven-Y × 4, ERROR scale-Y × 6, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 12, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 80, ERROR radius × 4, ERROR container-clip-X × 3, ERROR panel-width × 4, ERROR focus-trap × 4, ERROR token-color × 12, ERROR scroll-lock × 2, ERROR target × 19, ERROR grid-width × 1, WARN inverted-Y × 4, WARN inverted-X × 1 |
| hod-room | 640 | 5 | 0 | ERROR uneven-X × 7, ERROR scale-X × 17, ERROR numerals × 22, ERROR type × 159, ERROR uneven-Y × 4, ERROR scale-Y × 6, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 12, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 74, ERROR radius × 4, ERROR container-clip-X × 3, ERROR panel-width × 4, ERROR token-color × 12, ERROR target × 19, ERROR grid-width × 1, WARN inverted-Y × 4, WARN inverted-X × 1, ERROR overlap × 4 |
| physician-room | 638 | 6 | 0 | ERROR uneven-X × 6, ERROR scale-X × 16, ERROR numerals × 22, ERROR type × 159, ERROR uneven-Y × 4, ERROR scale-Y × 6, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 12, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 74, ERROR radius × 4, ERROR container-clip-X × 3, ERROR panel-width × 4, ERROR token-color × 12, WARN inverted-Y × 5, ERROR target × 19, ERROR grid-width × 1, WARN inverted-X × 1, ERROR overlap × 4 |
| radiologist-room | 633 | 6 | 0 | ERROR uneven-X × 6, ERROR scale-X × 16, ERROR numerals × 22, ERROR type × 155, ERROR uneven-Y × 4, ERROR scale-Y × 6, ERROR token-borderRightColor × 74, ERROR token-backgroundColor × 12, ERROR token-borderLeftColor × 70, ERROR token-borderTopColor × 74, ERROR token-borderBottomColor × 74, ERROR control × 74, ERROR radius × 4, ERROR container-clip-X × 3, ERROR panel-width × 4, ERROR token-color × 12, WARN inverted-Y × 5, ERROR target × 19, WARN inverted-X × 1, ERROR overlap × 4 |
| physician-emergency-chair | 617 | 13 | 0 | ERROR token-borderRightColor × 62, ERROR type × 88, ERROR scale-X × 40, ERROR token-color × 15, ERROR token-backgroundColor × 29, ERROR token-borderLeftColor × 58, ERROR token-borderTopColor × 61, ERROR token-borderBottomColor × 58, ERROR uneven-Y × 11, ERROR control × 95, ERROR edge × 4, ERROR numerals × 64, ERROR scale-Y × 5, ERROR grid-width × 6, WARN inverted-Y × 10, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR panel-width × 4, ERROR footer × 4, ERROR panel-scroll × 2, ERROR target × 3, WARN inverted-X × 3 |
| radiologist-request | 399 | 12 | 0 | ERROR token-borderRightColor × 26, ERROR type × 69, ERROR scale-X × 36, ERROR token-color × 11, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 22, ERROR token-borderTopColor × 25, ERROR token-borderBottomColor × 22, ERROR uneven-Y × 11, ERROR control × 68, ERROR numerals × 64, ERROR scale-Y × 4, ERROR grid-width × 6, WARN inverted-Y × 10, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR panel-width × 4, ERROR footer × 4, ERROR edge × 2, ERROR panel-scroll × 2, ERROR target × 2, WARN inverted-X × 2 |
| radiologist-in-person | 399 | 12 | 0 | ERROR token-borderRightColor × 26, ERROR type × 69, ERROR scale-X × 36, ERROR token-color × 11, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 22, ERROR token-borderTopColor × 25, ERROR token-borderBottomColor × 22, ERROR uneven-Y × 11, ERROR control × 68, ERROR numerals × 64, ERROR scale-Y × 4, ERROR grid-width × 6, WARN inverted-Y × 10, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR panel-width × 4, ERROR footer × 4, ERROR edge × 2, ERROR panel-scroll × 2, ERROR target × 2, WARN inverted-X × 2 |
| hod-assign-chair | 389 | 19 | 0 | ERROR token-borderRightColor × 26, ERROR type × 68, ERROR scale-X × 20, ERROR token-color × 15, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 22, ERROR token-borderTopColor × 25, ERROR token-borderBottomColor × 22, ERROR uneven-Y × 15, ERROR control × 26, ERROR numerals × 56, ERROR scale-Y × 4, WARN inverted-Y × 16, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR panel-width × 4, ERROR focus-trap × 4, ERROR focus-return × 4, ERROR layout-shift × 5, ERROR viewport × 50, ERROR target × 2, WARN inverted-X × 3 |
| hod-leave | 382 | 10 | 0 | ERROR token-borderRightColor × 30, ERROR type × 58, ERROR scale-X × 12, ERROR token-color × 75, ERROR token-backgroundColor × 33, ERROR token-borderLeftColor × 28, ERROR token-borderTopColor × 31, ERROR token-borderBottomColor × 62, ERROR uneven-Y × 8, ERROR control × 33, ERROR edge × 4, ERROR scale-Y × 5, WARN inverted-Y × 7, ERROR overlap × 1, ERROR target × 2, WARN inverted-X × 3 |
| physician-invitation | 353 | 10 | 0 | ERROR token-borderRightColor × 34, ERROR type × 54, ERROR scale-X × 12, ERROR token-color × 15, ERROR token-backgroundColor × 21, ERROR token-borderLeftColor × 30, ERROR token-borderTopColor × 33, ERROR token-borderBottomColor × 30, ERROR uneven-Y × 7, ERROR control × 53, ERROR edge × 4, ERROR numerals × 48, WARN inverted-Y × 7, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR focus-trap × 4, WARN inverted-X × 3 |
| physician-result | 343 | 13 | 0 | ERROR token-borderRightColor × 46, ERROR type × 42, ERROR scale-X × 12, ERROR token-color × 15, ERROR token-backgroundColor × 37, ERROR token-borderLeftColor × 42, ERROR token-borderTopColor × 45, ERROR token-borderBottomColor × 42, ERROR uneven-Y × 4, ERROR control × 43, ERROR edge × 4, ERROR scale-Y × 5, WARN inverted-Y × 10, ERROR target × 6, WARN inverted-X × 3 |
| hod-details | 331 | 15 | 0 | ERROR token-borderRightColor × 26, ERROR type × 64, ERROR scale-X × 32, ERROR token-color × 15, ERROR token-backgroundColor × 21, ERROR token-borderLeftColor × 22, ERROR token-borderTopColor × 25, ERROR token-borderBottomColor × 22, ERROR uneven-Y × 11, ERROR control × 26, ERROR numerals × 56, ERROR scale-Y × 4, WARN inverted-Y × 12, ERROR panel-width × 4, ERROR overlap × 1, ERROR panel-scroll × 2, WARN inverted-X × 3 |
| physician-notifications | 328 | 10 | 0 | ERROR token-borderRightColor × 30, ERROR type × 54, ERROR scale-X × 12, ERROR token-color × 15, ERROR token-backgroundColor × 21, ERROR token-borderLeftColor × 26, ERROR token-borderTopColor × 29, ERROR token-borderBottomColor × 26, ERROR uneven-Y × 3, ERROR control × 48, ERROR edge × 4, ERROR numerals × 44, WARN inverted-Y × 7, ERROR overlap × 16, WARN inverted-X × 3 |
| radiologist-duplicate | 313 | 12 | 0 | ERROR token-borderRightColor × 26, ERROR type × 60, ERROR scale-X × 28, ERROR token-color × 11, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 22, ERROR token-borderTopColor × 25, ERROR token-borderBottomColor × 22, ERROR uneven-Y × 11, ERROR control × 23, ERROR numerals × 60, ERROR scale-Y × 4, WARN inverted-Y × 10, ERROR panel-width × 4, ERROR edge × 2, ERROR panel-scroll × 2, WARN inverted-X × 2 |
| radiologist-sent | 313 | 12 | 0 | ERROR token-borderRightColor × 26, ERROR type × 60, ERROR scale-X × 28, ERROR token-color × 11, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 22, ERROR token-borderTopColor × 25, ERROR token-borderBottomColor × 22, ERROR uneven-Y × 11, ERROR control × 23, ERROR numerals × 60, ERROR scale-Y × 4, WARN inverted-Y × 10, ERROR panel-width × 4, ERROR edge × 2, ERROR panel-scroll × 2, WARN inverted-X × 2 |
| hod-org-chart | 274 | 10 | 0 | ERROR token-borderRightColor × 30, ERROR type × 42, ERROR scale-X × 12, ERROR token-color × 31, ERROR token-backgroundColor × 41, ERROR token-borderLeftColor × 26, ERROR token-borderTopColor × 29, ERROR token-borderBottomColor × 30, ERROR uneven-Y × 3, ERROR control × 25, ERROR edge × 4, WARN inverted-Y × 7, ERROR overlap × 1, WARN inverted-X × 3 |
| it-enable | 266 | 8 | 0 | ERROR token-borderRightColor × 14, ERROR type × 56, ERROR scale-X × 4, ERROR token-color × 7, ERROR token-backgroundColor × 17, ERROR token-borderLeftColor × 10, ERROR token-borderTopColor × 13, ERROR token-borderBottomColor × 10, ERROR uneven-Y × 3, ERROR control × 20, ERROR edge × 4, ERROR scale-Y × 4, ERROR numerals × 12, WARN inverted-Y × 7, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR focus-trap × 4, ERROR layout-shift × 4, ERROR viewport × 74, ERROR alignment-X × 1, ERROR target × 1, WARN inverted-X × 1 |
| it-restore | 243 | 8 | 0 | ERROR token-borderRightColor × 14, ERROR type × 52, ERROR scale-X × 4, ERROR token-color × 7, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 10, ERROR token-borderTopColor × 13, ERROR token-borderBottomColor × 10, ERROR uneven-Y × 7, ERROR control × 16, ERROR edge × 4, ERROR scale-Y × 4, ERROR numerals × 16, WARN inverted-Y × 7, ERROR scroll-lock × 4, ERROR backdrop × 4, ERROR focus-trap × 4, ERROR layout-shift × 3, ERROR viewport × 57, ERROR alignment-X × 1, WARN inverted-X × 1 |
| physician-status | 168 | 11 | 0 | ERROR token-borderRightColor × 18, ERROR type × 30, ERROR scale-X × 12, ERROR token-backgroundColor × 13, ERROR token-borderLeftColor × 14, ERROR token-borderTopColor × 17, ERROR token-borderBottomColor × 14, ERROR token-color × 15, ERROR uneven-Y × 3, ERROR control × 16, ERROR edge × 4, ERROR scale-Y × 4, WARN inverted-Y × 8, ERROR viewport × 8, WARN inverted-X × 3 |
| hod-awaiting | 151 | 9 | 0 | ERROR uneven-X × 3, ERROR scale-X × 8, ERROR token-borderBottomColor × 4, ERROR type × 93, ERROR scale-Y × 10, ERROR token-backgroundColor × 4, ERROR control × 16, ERROR token-borderTopColor × 4, ERROR uneven-Y × 4, WARN inverted-X × 3, WARN inverted-Y × 6, ERROR target × 5 |
| hod-minutes | 121 | 9 | 0 | ERROR uneven-X × 3, ERROR scale-X × 4, ERROR token-borderBottomColor × 4, ERROR type × 81, ERROR scale-Y × 10, ERROR control × 8, ERROR token-borderTopColor × 4, ERROR uneven-Y × 4, WARN inverted-X × 3, WARN inverted-Y × 6, ERROR target × 3 |
| hod-join | 86 | 3 | 0 | ERROR alignment-Y × 4, ERROR scale-Y × 8, ERROR uneven-X × 3, ERROR scale-X × 7, ERROR token-borderBottomColor × 8, ERROR type × 35, ERROR control × 16, ERROR uneven-Y × 4, ERROR target × 1, WARN inverted-Y × 3 |

## Capture failures


## Sketch deviations

Only clean boards qualify. Excluded references have no measured app delta. See [parity JSON](../artifacts/ui/parity.json).

- physician-home — excluded by sanity
- physician-worklist — excluded by sanity
- physician-cases — excluded by sanity
- physician-result — excluded by sanity
- physician-consultation — excluded by sanity
- physician-schedule — excluded by sanity
- physician-room — excluded by sanity
- physician-status — excluded by sanity
- hod-home — excluded by sanity
- hod-dashboard — excluded by sanity
- hod-cases — excluded by sanity
- hod-doctors — excluded by sanity
- hod-org-chart — excluded by sanity
- hod-leave — excluded by sanity
- hod-assignment — excluded by sanity
- hod-schedule — excluded by sanity
- hod-consultation — excluded by sanity
- hod-room — excluded by sanity
- hod-reassign — excluded by sanity
- it-home — excluded by sanity
- it-ops — excluded by sanity
- it-accounts — excluded by sanity
- it-models — excluded by sanity
- it-quarantine — excluded by sanity
- it-audit — excluded by sanity
- it-schedule — excluded by sanity
- it-enable — excluded by sanity
- it-restore — excluded by sanity
- radiologist-home — excluded by sanity
- radiologist-worklist — excluded by sanity
- radiologist-reading-station — excluded by sanity
- radiologist-reports — excluded by sanity
- radiologist-consultation — excluded by sanity
- radiologist-room — excluded by sanity
- radiologist-schedule — excluded by sanity
- radiologist-request — excluded by sanity
- radiologist-sign-off — excluded by sanity
- physician-emergency-chair — excluded by sanity
- hod-assign-chair — excluded by sanity
- physician-invitation — excluded by sanity
- radiologist-opinions — excluded by sanity
- radiologist-decision — excluded by sanity
- hod-people — excluded by sanity
- hod-invite — excluded by sanity
- hod-end — excluded by sanity
- hod-awaiting — excluded by sanity
- hod-minutes — excluded by sanity
- physician-notifications — excluded by sanity
- radiologist-consultation:empty — excluded by sanity
- hod-details — excluded by sanity
- hod-join — excluded by sanity
- radiologist-duplicate — excluded by sanity
- radiologist-in-person — excluded by sanity
- radiologist-sent — excluded by sanity
- hod-opinions — excluded by sanity
- hod-decision — excluded by sanity
- radiologist-people — excluded by sanity
- hod-external — excluded by sanity
- hod-secretary — excluded by sanity
- hod-finalize — excluded by sanity

## Legacy findings

- function-disallowed-list × 15
- project/spacing × 898
- declaration-no-important × 28
- color-no-hex × 113
- no-restricted-syntax × 21
- react-hooks/exhaustive-deps × 1

[Source locations](../artifacts/ui/lint.json). Examples include literal #f5c451 in features/physician/physician.css and local --surface aliases in features/admin/admin.css, features/consultation/meeting.css and consultation-desk.css. Admin, governance and physician each define Schedule.tsx around WeekGrid and their own Badge variants. Review these wrappers for duplication while preserving role-specific behavior. These are review candidates, not proven dead code.

## Proposed order

1. Resolve capture failures and board conflicts. Confirm the token contract and panel dimensions.
2. Address shared typography, color, controls, focus, AppShell and modal behavior. Remeasure.
3. Work through the ranked screens above, prioritizing blocked actions and clipping over visual drift.

## Visual review of the baseline

Reviewed the following screenshots at reduced size. These observations cover a sample. Other captures have automated measurements only.

| Screenshot | Observation |
|---|---|
| [HoD cases](../artifacts/ui/hod-cases/1280x720-many.png) | The case table continues below the viewport. The selected case and reassignment action stay visible on the right. |
| [Radiologist worklist](../artifacts/ui/radiologist-worklist/1024x768-many.png) | Triage, secondary review and filters take most of the first viewport. Only a few worklist rows fit. |
| [HoD schedule](../artifacts/ui/hod-schedule/1280x720-many.png) | Simultaneous events collapse into narrow strips in one day column. Their captions are unreadable. |
| [Radiologist home](../artifacts/ui/radiologist-home/1024x768-many.png) | Four counts fit across the top. The consultation list continues below the fold. |
| [Radiologist schedule](../artifacts/ui/radiologist-schedule/1024x768-many.png) | The week grid occupies most of the first view. The month and filter panels only begin at its lower edge. |
| [HoD home](../artifacts/ui/hod-home/1280x720-many.png) | Reassign buttons align vertically. Consultations and leave requests occupy the narrower right column. |
| [Physician worklist](../artifacts/ui/physician-worklist/390x844-many.png) | Navigation wraps across multiple lines. Counts and filters push the first patient entry near the bottom. |
| [HoD doctors](../artifacts/ui/hod-doctors/1280x720-default.png) | One roster row leaves a large empty area beside a much taller profile column. |
| [Radiologist reports](../artifacts/ui/radiologist-reports/1024x768-many.png) | The signed report detail begins under the list. The pane shows several unavailable results. |
| [Physician consultation](../artifacts/ui/physician-consultation/1440x900-many.png) | The list and selected case are side by side. The participant details continue below the viewport. |
| [Consultation 1440](../artifacts/ui/physician-consultation/1440x900-default.png) | A single result leaves open space beside the much taller case panel. |
| [Consultation 1280](../artifacts/ui/physician-consultation/1280x720-default.png) | The patient row wraps and the session progress extends below the viewport. |
| [Consultation 1024](../artifacts/ui/physician-consultation/1024x768-default.png) | The case panel moves below the table and the filters wrap onto a second row. |
| [Consultation 390](../artifacts/ui/physician-consultation/390x844-default.png) | The rightmost table columns are outside the initial view. Navigation and filters consume most of the screen. |

## Open questions

- Resolve action blue and #161719 in DESIGN.md versus amber and #222326 in the earlier repository instructions.
- Confirm whether the resizable meeting rail should start at 360px or the provisional 400px threshold. Confirm the responsive width rules for list details.
- Decide which failed boards to repair first. No visual parity claim is supported until a reference passes and its fixture data matches.

The 24 menu destinations use seven service conditions. The 35 additional interaction paths use only their targeted fixture. The run does not establish that every possible dialog or nested state has been exercised. Geometry and focus checks are heuristics. Inspect the reported rectangles before making changes.
