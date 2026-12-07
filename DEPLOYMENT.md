# Deploy Storely with Dokploy

This configuration builds and hosts the frontend, API, and a **new PostgreSQL database** together. Only the frontend needs a public domain:

```text
https://example.com          -> frontend (Nginx, port 80)
https://example.com/api/...  -> backend (Node, port 3000)
https://example.com/uploads/ -> backend uploads
```

The API and database communicate over Docker's private network. You do not need to publish ports 3000 or 5432 on the VPS.

## 1. Put the deployment files in your Git repository

Commit and push these changes to the branch Dokploy will deploy. Keep real credentials out of Git. The root `docker-compose.yml` builds both images directly from the repository.

## 2. Create the Dokploy service

1. Open your project in Dokploy and create a **Docker Compose** service.
2. Select your Git provider/repository and branch.
3. Use **Docker Compose**, rather than Stack, because this configuration builds images from source.
4. Set the Compose path to `./docker-compose.yml` and keep the repository root as the working directory.

## 3. Configure the environment

Copy `.env.production.example` into the service's **Environment** editor. Replace:

- `DB_PASSWORD`: a random hex password, at least 32 characters. Hex avoids URL encoding issues in the database connection string.
- `JWT_SECRET`: a separate random secret, at least 32 characters.
- `FRONTEND_URL`: your exact public URL, for example `https://example.com`, without a trailing slash.
- Cloudinary credentials: your own account, required for image uploads.
- `MAIL_*`: your email provider's SMTP settings, for email verification and password reset.
- Optional Google and AI credentials if using those features.

Generate a secret locally with this command; run it twice to get independent values:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Dokploy writes the editor contents to `.env`. Compose explicitly loads this file into the API container. Frontend configuration is public and compiled at build time; its API URL is already set to `/api`. Never place private keys in `VITE_*` variables.

For Google login, register `https://example.com/api/auth/google/callback` as an authorized redirect URI and use that value in `GOOGLE_CALLBACK_URL`.

## 4. Add your domain and deploy

1. Create a DNS **A record** pointing your domain at the VPS public IPv4 address. If you have an AAAA record, it must point at this VPS too.
2. In the Compose service's **Domains** tab, add your domain with service **`frontend`**, container port **`80`**, and path **`/`**.
3. Enable HTTPS using Let's Encrypt. Ports 80 and 443 must be reachable on the VPS.
4. Deploy. Redeploy after changing Compose domains so Dokploy applies the routing configuration.

Use the apex domain (such as `example.com`) for the first deployment. The app already interprets many subdomains as store slugs. Individual stores can initially use their existing path routes; wildcard store subdomains require additional wildcard DNS, routing, and certificate configuration.

On first deployment, Postgres initializes, the `migrate` service creates the schema and default theme/component library, and the API starts after migrations succeed. The frontend starts after the API passes its database readiness probe. The migration service exiting with code 0 is expected.

## 5. Verify the deployment

- Open `https://example.com` and refresh a nested page to check React routing.
- Open `https://example.com/api/health`; expect HTTP 200 and `{"status":"ok"}`.
- Register an account, verify email, create a store, and test an image upload.
- If deployment fails, inspect the `migrate` logs first, then `backend` and `frontend` logs in Dokploy.

## Builds and local Docker verification

The frontend production command is:

```bash
cd Frontend
npm ci
npm run build
```

It outputs `Frontend/dist`. The frontend Dockerfile builds it with `VITE_API_URL=/api` and serves it using Nginx with React route fallback and API proxying. Vite's development server is not used in production.

The backend runs source JavaScript directly. `npm ci` generates the Prisma client, `prisma migrate deploy` applies database migrations, and `node server.js` starts the API. Its Docker image retains the Prisma CLI for the separate migration service.

To check the whole build on a machine with Docker running, copy `.env.production.example` to `.env`, fill in the values, and run from the repository root:

```bash
docker compose config --quiet
docker compose build
docker compose up -d
docker compose ps
docker compose exec frontend wget -qO- http://localhost/api/health
```

No host ports are published by this Compose file; Dokploy supplies public routing on the VPS.

## Database and persistence

- This deployment uses the checked-in Prisma baseline and is intended for a **fresh database**. Do not point it at an existing database without first comparing its schema and baselining its migration history.
- The old `npm run migrate` SQL runner is a separate migration history. Do not run it against this deployment, and do not run the old demo seed script in production: it creates accounts with fixed passwords.
- PostgreSQL data and local uploads live in named volumes and survive ordinary redeployments. Configure backups before storing customer data; deleting volumes deletes that data.
- Future schema changes should be checked-in Prisma migrations applied by `prisma migrate deploy`. Do not use `prisma migrate dev` or `db push` against production.
- Credentials previously hardcoded in source should be rotated in the provider account; removing them from the current file does not remove them from Git history.

## References

- [Dokploy Docker Compose configuration and environment variables](https://docs.dokploy.com/docs/core/docker-compose)
- [Dokploy Compose domain routing](https://docs.dokploy.com/docs/core/docker-compose/domains)
