# Co-op Evaluation Prototype

Django + SQLite prototype for relationship-aware UW co-op evaluation workflows.

## Run

```bash
uv run python manage.py migrate
uv run python manage.py seed_demo
uv run python manage.py runserver 127.0.0.1:8000
```

Seed users all use password `password123`:

- `vp`: sees all work terms, assigns managers, reviews manager-submitted evaluations, and exports UW-ready evaluations.
- `manager`: manages the first two demo students and can complete final evaluations.
- `manager2`: manages the third demo student.

## Cloudflare Worker

The Cloudflare Worker + D1 port lives in `worker/`.

Live demo:

```text
https://8090demo.anouar.ca
```

Local Worker run:

```bash
cd worker
npm install
npx wrangler d1 migrations apply uw-coop-evaluations --local
npm run dev
```

Deploy:

```bash
cd worker
npx wrangler d1 migrations apply uw-coop-evaluations --remote
npx wrangler deploy
```
