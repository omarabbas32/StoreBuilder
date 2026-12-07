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

To use Groq by default, set `AI_PROVIDER=groq` and provide `GROQ_API_KEY` in the Compose service's Environment editor or the API application's environment. Set these in `Backend/.env` for local development. Restart the backend locally or redeploy after changing the environment. In the dashboard AI Assistant, choose **Server default** to follow `AI_PROVIDER` if your browser has a provider selected. The optional `GROQ_MODEL` defaults to `openai/gpt-oss-120b`.

The API redirects back to `${FRONTEND_URL}/auth/callback` after Google authentication, including on errors. For the shared DuckDNS domain, set API `GOOGLE_CALLBACK_URL=https://storelyy.duckdns.org/api/auth/google/callback` and `FRONTEND_URL=https://storelyy.duckdns.org`. Register the exact callback URI in Google Cloud's OAuth web client settings; the frontend `/auth/callback` route is a separate destination and is not the Google redirect URI. Redeploy the API after updating these runtime settings and start a new sign-in attempt.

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

It outputs `Frontend/dist`. Compose selects the Dockerfile's `compose` stage, which builds with `VITE_API_URL=/api` and serves it using Nginx with React route fallback and API proxying. The default `standalone` stage serves the frontend without an internal API proxy. Vite's development server is not used in production.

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

## Separate Dokploy API and frontend applications

If deploying two Dokploy Applications instead of the Compose service, build each from its own directory (`Backend` and `Frontend`). Route the API domain to container port 3000 and the frontend domain to port 80. Provision PostgreSQL separately, set the API's database environment variables, and apply `prisma migrate deploy` before starting the API against a fresh database.

For `storelyy.duckdns.org` and `api.storelyy.duckdns.org`, set these **frontend build arguments**:

```env
VITE_API_URL=https://api.storelyy.duckdns.org/api
VITE_APP_DOMAIN=storelyy.duckdns.org
```

Set this runtime environment variable on the **API**:

```env
FRONTEND_URL=https://storelyy.duckdns.org
```

Rebuild the frontend after changing `VITE_*` settings; changing runtime variables alone does not update an existing Vite bundle. Leave Docker Build Stage empty (or select `standalone`) for separate Dokploy applications. The default image uses a standalone Nginx configuration without the Compose-only `backend` hostname, regardless of the API URL. Configure Google callback URLs against the API domain when Google login is enabled.

If both applications use `storelyy.duckdns.org`, set `VITE_API_URL=https://storelyy.duckdns.org/api`. In Dokploy, route `/` to web port 80 and `/api` to API port 3000. Leave Internal Path empty and Strip Path disabled so the API receives its `/api` prefix. If using local uploaded assets, add a `/uploads` route to the API too. Enable HTTPS on the routes. Build arguments remain required when choosing a different API URL, but missing build arguments no longer prevent Nginx from starting.

The application root opens the platform landing page/dashboard. Stores remain accessible at `/s/<actual-store-slug>` or as configured store subdomains. DuckDNS allocations are recognized as application roots automatically; `VITE_APP_DOMAIN` explicitly configures the root for other multi-label domains too.

## Database and persistence

- This deployment uses the checked-in Prisma baseline and is intended for a **fresh database**. Do not point it at an existing database without first comparing its schema and baselining its migration history.
- The old `npm run migrate` SQL runner is a separate migration history. Do not run it against this deployment, and do not run the old demo seed script in production: it creates accounts with fixed passwords.
- PostgreSQL data and local uploads live in named volumes and survive ordinary redeployments. Configure backups before storing customer data; deleting volumes deletes that data.
- Future schema changes should be checked-in Prisma migrations applied by `prisma migrate deploy`. Do not use `prisma migrate dev` or `db push` against production.
- Credentials previously hardcoded in source should be rotated in the provider account; removing them from the current file does not remove them from Git history.

## References

- [Dokploy Docker Compose configuration and environment variables](https://docs.dokploy.com/docs/core/docker-compose)
- [Dokploy Compose domain routing](https://docs.dokploy.com/docs/core/docker-compose/domains)
