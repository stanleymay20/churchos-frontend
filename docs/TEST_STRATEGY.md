# Tests

| Layer | Command | Needs | In CI |
|---|---|---|---|
| Types and unit tests (46) | `npm test` | Nothing | Yes |
| Scripture matches its source (317 verses) | `npm run scripture -- --check` | Nothing | Yes |
| Browser tests (24): the episode from start to finish by three routes, two still minutes, evidence cards, repeated offerings, the goat and the fire, missing files, route, walls, phone, presentation, review, VR, AR, iPhone file, no-3D fallback, accessibility | `npm run test:e2e` | A build | Yes |
| **Real sign-in** (1 long test) | `npm run build:signin && npm run test:signin` | Backend, PostgreSQL, sign-in emulator | **No**, run by hand |
| Backend (17) | `pytest` | Nothing | Yes |
| Backend start, migrate, roll back | CI job | PostgreSQL 16 | Yes |

## Running the sign-in test

```sh
npx firebase-tools emulators:start --only auth --project demo-churchos   # port 9099
# in the backend, against an empty local database
ENVIRONMENT=development DATABASE_URL=postgresql://... CORS_ORIGINS=http://localhost:4174 \
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIREBASE_PROJECT_ID=demo-churchos \
BOOTSTRAP_ADMIN_UIDS=admin uvicorn app.main:app --port 8000
```

It uses made-up people. It covers a wrong password, a new member with no access, role changes, a private prayer kept in
the database, a second person on the same computer, and a disabled account.

## What automated tests cannot show

Real devices, frame rate, comfort in a headset, how it looks, whether people learn, and whether the teaching is sound.
