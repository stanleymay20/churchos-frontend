# Deployment and recovery

**Now:** the website has a preview on Netlify. The backend is not deployed anywhere.

## Staging backend, once the owner picks accounts

1. New, separate Firebase project on the free plan, email sign-in only. No billing account attached.
2. Empty PostgreSQL 16 database. Not the ScrollLibrary or Stuora staging database.
3. Backend variables: `ENVIRONMENT=staging`, `DATABASE_URL`, `CORS_ORIGINS` (exact preview address), `FIREBASE_SERVICE_ACCOUNT_JSON`,
   `BOOTSTRAP_ADMIN_UIDS`, `FORWARDED_ALLOW_IPS`. Leave `ENABLE_AI_CHARACTERS` off.
4. Website variables, for previews only: the five `REACT_APP_` values in `.env.example`.
5. Check `/health/ready`, then sign in with made-up people.

## Release

Merge order: frontend #1, #2, then the Tabernacle PR; backend #1. Each needs the owner's approval. Production also needs a
domain, a theologian's sign-off and the open items in SECURITY_AND_PRIVACY.

## Going back

Website: publish an earlier Netlify deploy. Backend: redeploy the previous image, then `alembic downgrade -1` only if the change
altered the database and a backup exists.

## Backup

`pg_dump -Fc` daily, kept 30 days away from the database host, with a restore rehearsal each month. A dump and restore was
rehearsed once on a local PostgreSQL 16 with made-up data. **No live backup exists, because there is no live database.**
