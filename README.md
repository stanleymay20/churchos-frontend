# ChurchOS

Explore the Bible in 3D, learn it, remember it and apply it. Ministry tools connect to the
[backend](https://github.com/stanleymay20/churchos-backend).

```sh
npm install
npm start            # http://localhost:3000
npm test             # unit tests
npm run build && npm run test:e2e
npm run scripture    # re-extract quoted verses from their source
```

The public areas (`/holy-land`, `/learn`) need no server or keys. Settings are in `.env.example`.

Start with [the recovery report](docs/RECOVERY_REPORT.md), then [the vision register](docs/HISTORICAL_RECOVERY_REGISTER.md),
[ScrollXR architecture](docs/adr/0001-scrollxr-web-first.md) and [theological integrity](docs/THEOLOGICAL_INTEGRITY.md).
