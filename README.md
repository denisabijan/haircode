# haircode. — Decode your hair.

A desktop-first React and Node.js website for personal cosmetic hair-care information. An AI-assisted portfolio project focused on integrating a React web application with a TypeScript backend and real external services.

## Quick start

Install Node.js LTS (22.12+ or 24) and open this folder in VS Code.

```bash
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. The Node API listens on port 3001. A clearly marked local demo opens automatically with a fictional questionnaire and empty journal. The default demo does not need credentials. Internet access is needed for product lookups. To enable your own cloud accounts and Gemini generation, follow the optional configuration below.

## What it does

- A desktop editorial homepage, React navigation and interactive day/night routine with CSS-generated sun, moon, progress bar and checkable steps.
- Editable personal hair questionnaire, optional dry/wet photos, and server-side Gemini cosmetic report.
- Real Open Beauty Facts lookup, webcam and barcode photo decoding via ZXing, and manually entered products.
- Up to five ingredient-label photos, read locally using Tesseract.js; review required before evaluation.
- Transparent personal avoid-list matching, optional Gemini ingredient explanation, and journal with favorites, search and deletion.
- Optional reviewed contribution through Open Beauty Facts' website (copy the verified data; **no automatic writes**).
- Real Firebase email/password sign-up, sign-in, reset and Firestore account-scoped storage once configured. Logged-out visitors may use the explicit local demo (localStorage). No fake live AI.
- COSMILE Europe reference link; not a copied database.

## Optional cloud configuration

1. Create a Firebase project (Spark is sufficient for basic portfolio testing), register a Web app, and enable Authentication > Email/Password.
2. Create a Cloud Firestore database in production mode. Publish `firestore.rules` for a dedicated project. Do not overwrite another application's rules.
3. Run `npm run setup -- --firebase` and enter your Web SDK config and an optional Gemini API key from Google AI Studio. The wizard keeps credentials in the ignored `.env.local` file and attempts a small, fictional generation to check model availability. Restart the dev server.
4. Open HairCode, create an account, and save a profile. Log out and back in to verify persistence.

Never commit `.env.local`, a server API key, or a service account file. The public repository intentionally omits the original test project's configuration. Firebase Web SDK identifiers are not server secrets, but use your own project to avoid consuming somebody else's quota.

## Architecture

React + TypeScript components render everything, from forms to animated visual elements. CSS controls styling. Node.js + Express handles HTTP, external product requests, Firebase ID-token checks and Gemini. The browser uses the Firebase SDK for authenticated user-owned storage.

```
src/
  main.tsx             React entry
  App.tsx              Navigation, global state, save actions, homepage
  domain.ts            Plain TypeScript types, barcode, routine & label rules
  components/          Reusable animated routine, auth dialog, readers
  pages/               Profile, product lab, and journal screens
  firebase.ts          Firebase web configuration and optional emulator
  storage.ts           Local demo and Firestore persistence
  api.ts               REST client and Firebase token
  ocr.ts               Local OCR worker
  style.css            Entire desktop-first design
server/
  index.ts             Express server, endpoints, authentication, rate limit
  products.ts          Open Beauty Facts GET request
  gemini.ts            Gemini Developer API call, server-side only
scripts/prepare-ocr.mjs  Copies local OCR engine from npm packages
scripts/setup.mjs        Prompts privately for a Gemini key and tests it
tests/                 Node test runner (no extra framework)
firestore.rules        Per-user ownership rule
```

## Verification

```bash
npm test
npm run build
npm start
```

The production preview serves the site and API together from localhost:3001. The source project does not include credentials, node_modules, or generated OCR assets. npm dev/build automatically prepares the OCR assets from the pinned dependencies.

## Important boundaries

- No medical diagnosis, allergy safety guarantee or fake hair health percentages. The routine is an educational rule-based checklist, not a medical prescription.
- The community product database can have missing, stale or incorrect labels. A network failure is different from a missing product; the site explains both. OCR is a draft that must be checked by the user.
- Ingredient label photos are processed locally; hair analysis photos are sent only with consent and are not saved to Firestore. Use non-identifying images, especially with a free AI plan.
- Database contributions open the public website for manual review and submission.
- Firebase authentication, Firestore persistence, per-user rules and server-side token verification were checked against a dedicated test project. The public repository intentionally omits that configuration and any Gemini key. No public deployment has been prepared.
- Live API calls require network; Gemini requires the local secret key. The server is a local portfolio backend with in-memory IP rate limits, not hardened for public production. Firestore is a deliberately small document (last 30 checks, last 180 routine periods); a production site should use per-item collections and independent security/retention reviews.
- The demo is fictional and local-only; avoid private data when using it. Clear browser storage to reset. No student, patient, or consumer records are bundled.
- The editorial hero photo was generated for this project.

## Documentation

See [verification notes](docs/TESTING.md). Official docs: [Firebase](https://firebase.google.com/docs), [Gemini API](https://ai.google.dev/gemini-api/docs), [Product Opener](https://openfoodfacts.github.io/documentation/), [Tesseract.js](https://github.com/naptha/tesseract.js).

The single-page app uses small React components, a typed domain layer, explicit API boundaries, and a local development mode.

## Screenshots

![Desktop homepage](docs/home.png)

See [verification notes](docs/TESTING.md), plus the night routine and product lab screenshots in docs/.
