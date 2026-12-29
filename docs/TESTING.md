# Verification — desktop web

- Clean dependency installation: npm ci completed with the pinned lockfile.
- npm test: 9 tests passed (barcode checksum, ingredient review guard, case-insensitive avoid-list matching, routine generation, API contract tests).
- npm run build: TypeScript + Vite passed. Vite reports a non-blocking large-bundle warning.
- Real local Chromium run at 1440 × 1000: homepage rendered, Day/Night switch, checked step saved and restored on reload, profile saved, a fictional product correctly flagged against the demo avoid-list, unverified label blocked, journal save and favorites, real OCR on a synthetic sample label, rejected selection of six photos, actual barcode image decoding.
- Live Open Beauty Facts request through local Node: returned a missing-product result for a valid test barcode. The found-product case is covered with a mocked response.
- No browser page errors in the exercised flows.
- Screenshots in this folder are captured from the running site with fictional test data.

- Actual Chromium virtual-webcam tests: ZXing read a real synthetic EAN-13, stopped the stream, and returned the barcode; webcam-captured ingredient label processed through Tesseract OCR; dry-hair capture and unchecked consent verified. Physical hardware and Windows permissions still need a user check.
- Firebase official Auth/Firestore emulators: real SDK sign-up, read/write, sign-out/in persistence, private per-user rules and Express token verification passed.
- **Real cloud Firebase**: a disposable fictional account was created in a dedicated Firebase project, a Firestore document was written/read, cross-user access was denied, sign-out/sign-in restored data, and the Express backend verified its Firebase ID token. Test data and account were removed. The production security rules were published and the Spark plan verified in the console.
- Gemini: request structure and response parsing tested using mocks. Live generation requires a separately configured key and quota; the setup wizard checks this using a fictional prompt.

Remaining manual checks: Gemini free-tier quota and generation from your local machine, physical webcam permissions, submitting public product data. Manual contribution requires your own account.
