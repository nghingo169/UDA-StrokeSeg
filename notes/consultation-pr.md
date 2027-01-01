# Redesign the radiologist Consultation page

Radiologists can filter sessions, search by study or consultation ID, inspect session progress, join live rooms with audio and video initially off, and request a consultation in a keyboard-accessible drawer. The physician and department assignment flows remain separate.

## Design decisions and deviations

- The shared CSS tokens for the surface, raised surface, divider, control border and selected fill differ from DESIGN.md and the sketch. The page uses the existing runtime tokens to maintain consistency with adjacent screens. The selected fill is slightly darker than the sketch.
- The sidebar retains the existing logo, icons and sign-out action. The muted queue text reports actual critical cases, loading and failure states. It says “No critical cases” only for a successfully loaded queue with no critical cases.
- Additional API states appear under All with their own labels. Cancelled rooms and sessions without consensus are excluded from Finalized. Participants reflect the API roster.
- Narrow list columns wrap the toolbar and place status below the details. Below 760px the time moves above the details and navigation scrolls horizontally.
- The request drawer follows the written brief. The study requires explicit selection. Urgent and the first common reason are initially selected. The existing API encodes urgency in the trigger reason.

## Verification

- Typecheck and production build passed. Vite reported browser externalization and large chunk warnings.
- Playwright passed at 1440, 1100, 760 and 390 pixels with mocked API responses. Coverage includes loading, empty, error and retry, filtering, focus return, validation, failed creation and recovery, selection, and failed and successful join requests.
- All 22 diagnostic report tests passed. Live media and a real hospital backend were not exercised.
