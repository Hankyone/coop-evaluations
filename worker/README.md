# Cloudflare Worker Port

Cloudflare Worker + D1 port of the Django prototype. The Django app remains unchanged.

## Local

```bash
npm install
npx wrangler d1 migrations apply uw-coop-evaluations --local
npm run dev
```

## Deploy

Create the D1 database once:

```bash
npx wrangler d1 create uw-coop-evaluations
```

Put the returned `database_id` into `wrangler.jsonc`, then run:

```bash
npx wrangler d1 migrations apply uw-coop-evaluations --remote
npx wrangler deploy
```

Live demo:

```text
https://8090demo.anouar.ca
```

Demo users:

- `vp` / `password123`
- `manager` / `password123`
- `manager2` / `password123`
