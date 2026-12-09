# Folio

A complete, production-minded personal blog: a quiet public journal, a private editorial dashboard, and the boring-but-important parts — authentication, image uploads, migrations, tests, Docker, and deployment notes — already wired together.

Built with Next.js App Router, TypeScript, PostgreSQL, Prisma, Tailwind CSS, TipTap, Zod, and a small hand-rolled component system.

## What you get

- Public home page, paginated story archive, full-text search, category/tag filters, and post detail pages.
- SEO metadata, Open Graph/Twitter cards, sitemap, robots rules, RSS-free but clean semantic HTML, light/dark themes, and responsive layouts.
- Admin sign-in with database-backed sessions, HTTP-only cookies, scrypt password hashing, login rate limiting, and protected dashboard routes.
- Full post lifecycle: create, edit, preview, publish, unpublish, delete, featured images, categories, tags, search, filters, sorting, and pagination.
- Rich-text editor with server-side HTML sanitization before storage.
- Image uploads validated by magic bytes and dimensions; the admin browser converts non-GIF images to WebP before upload. Local disk, S3-compatible storage, or Cloudflare R2.
- JSON API for post CRUD with session authentication and same-origin checks.
- Docker image, Compose stack, health checks, automatic migrations, optional Caddy HTTPS, optional Cloudflare Tunnel.
- Vitest unit and integration tests, plus ESLint and strict TypeScript checks.

There are **no default credentials** and no public registration.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, Proxy) |
| Language | TypeScript (strict) |
| UI | Tailwind CSS v4, Radix primitives, hand-built shadcn-style components |
| Editor | TipTap 3 |
| Database | PostgreSQL 17 + Prisma 6 |
| Validation | Zod 4 |
| Auth | Opaque session tokens stored in PostgreSQL, scrypt passwords |
| Images | Browser-side WebP conversion; local volume, S3, or Cloudflare R2 |
| Tests | Vitest 5 (unit + PostgreSQL integration) |
| Runtime | Node.js 22+ or Cloudflare Workers |

## Quick start with Docker

This is the recommended path for trying the app or running it on a VPS.

### 1. Prerequisites

- Docker Engine 24+ with the Compose plugin (or a compatible Podman setup).
- `openssl` for generating secrets.

### 2. Create environment values

```bash
cp .env.example .env
openssl rand -hex 24      # use as POSTGRES_PASSWORD
openssl rand -base64 48   # use as SESSION_SECRET
```

Edit `.env` and set at least:

```dotenv
APP_URL=http://localhost:3000
POSTGRES_USER=folio
POSTGRES_PASSWORD=<the hex value you generated>
POSTGRES_DB=folio
SESSION_SECRET=<the base64 value you generated>
```

`POSTGRES_PASSWORD` is embedded in the database URL, so keep it URL-safe (hex is ideal). If you later deploy at `https://blog.example.com`, change `APP_URL` and rebuild the app image so social metadata uses the right origin.

### 3. Start the stack

```bash
docker compose up -d --build
```

This starts PostgreSQL, runs `prisma migrate deploy` in a one-shot migration container, then starts the app. The app is available at <http://localhost:3000>, and PostgreSQL is bound to `127.0.0.1` only — never the public internet.

Check status and logs:

```bash
docker compose ps
docker compose logs -f app
```

### 4. Create your admin account

Interactive, hidden password input:

```bash
docker compose run --rm migrate npm run admin:create
```

Or set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`, then run the seed:

```bash
docker compose run --rm migrate npx prisma db seed
```

Sign in at <http://localhost:3000/admin/login>. After signing in, open **Settings** to update your name and password.

Optional sample content: set `SEED_DEMO=true` in `.env` (with an admin account present), then run:

```bash
docker compose run --rm migrate npx prisma db seed
```

## Local development (without Docker for the app)

### Prerequisites

- Node.js 22 or newer, npm 10+.
- PostgreSQL 16 or 17 running locally.

### 1. Install dependencies

```bash
npm install
```

If your npm version blocks dependency install scripts, approve the required Prisma/Sharp tooling:

```bash
npm approve-scripts --allow-scripts-pending
```

### 2. Configure environment

```bash
cp .env.example .env
```

Set a local database URL, for example:

```dotenv
DATABASE_URL=postgresql://folio:your-password@localhost:5432/folio?schema=public
APP_URL=http://localhost:3000
SESSION_SECRET=<at least 32 random characters>
STORAGE_DRIVER=local
UPLOAD_DIR=./public/uploads
```

Create the database/user with your normal PostgreSQL tooling, for example:

```bash
createdb folio
```

Or with a disposable local container:

```bash
podman run -d --name blogcrud-db \
  -e POSTGRES_USER=folio -e POSTGRES_PASSWORD=your-password -e POSTGRES_DB=folio \
  -p 127.0.0.1:5432:5432 docker.io/library/postgres:17-alpine
```

### 3. Prepare the database and admin

```bash
npm run db:deploy
npm run admin:create
```

`npm run db:deploy` applies the committed migrations. Use `npm run db:migrate` only when you are developing a schema change and want Prisma to create a new migration.

Create the first admin with either method:

```bash
# Interactive prompts, hidden password
npm run admin:create

# Non-interactive via ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD in .env
npm run db:seed
```

If an admin with that email already exists, the CLI exits with instructions. To intentionally reset its password, set `ADMIN_UPDATE_EXISTING=true` and use the seed (or rerun the script with that variable).

### 4. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>. The dashboard is at `/admin`.

## Environment reference

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Node/Docker only | PostgreSQL connection string for local, Docker, migrations, and scripts. On Workers, Hyperdrive supplies the runtime connection. |
| `APP_URL` | Yes | Public origin. Production is `https://blog.samyambista.com.np`. Used for metadata, CSRF origin checks, and sitemap. |
| `SESSION_SECRET` | Yes | At least 32 characters. HMAC key for session token hashes. Rotating it signs everyone out. |
| `SESSION_TTL_DAYS` | No | Session lifetime, default `7`. |
| `STORAGE_DRIVER` | No | `local` (default), `s3`, or `r2`. Use `r2` on Cloudflare Workers. |
| `UPLOAD_DIR` | Local only | Directory for uploaded images, default `./public/uploads`. In Docker it is `/app/uploads`. |
| `MAX_UPLOAD_BYTES` | No | Upload ceiling in bytes, default `5242880` (5 MB), maximum 20 MB. |
| `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` | S3 only | Bucket connection details. |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | S3 only | Bucket credentials. |
| `S3_PUBLIC_URL` | S3 only | Public base URL for the bucket/CDN. |
| `S3_FORCE_PATH_STYLE` | No | `true` for MinIO and some compatible providers. |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seed only | First admin bootstrap. Never commit these. |
| `SEED_DEMO` | No | `true` adds three sample published stories. |
| `DOMAIN` | Edge profile | Hostname Caddy should serve. |
| `CLOUDFLARE_TUNNEL_TOKEN` | Tunnel profile | Token for a remotely managed Cloudflare Tunnel. |

On Workers, `APP_URL`, `SESSION_TTL_DAYS`, `STORAGE_DRIVER`, and `MAX_UPLOAD_BYTES` live in the `vars` block of `wrangler.jsonc`. `SESSION_SECRET` is a Worker secret. Database credentials belong only in the Hyperdrive configuration and are not exposed to the Worker as environment variables.

## Using the dashboard

- **Overview** — counts, recent drafts, quick actions.
- **Posts** — search, status/category filters, sorting, publish/unpublish, delete.
- **New/Edit post** — title, slug, excerpt, rich content, featured image, categories, tags, status. Saving redirects back with a confirmation toast. The editor warns before leaving with unsaved changes.
- **Preview** — private draft preview for signed-in admins.
- **Taxonomy** — create, rename, re-slug, and delete categories/tags; posts are preserved when taxonomy is removed.
- **Settings** — update profile name, change password, sign out other sessions.

Public visibility rules are strict: only posts with `status = PUBLISHED` **and** a `publishedAt` in the past are readable. Drafts and unpublished posts return 404 publicly and are never included in the sitemap.

## API

All write endpoints require an authenticated admin session and a same-origin `Origin` header. The write API is intended for automation with a browser session or a server-side client; there is no separate API-key flow.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/posts` | Public | Published posts; supports `page`, `q`, `category`, `tag`. |
| `POST` | `/api/posts` | Admin | Create a post from JSON. |
| `GET` | `/api/posts/:id` | Public for visible posts; draft access requires admin | Read one post. |
| `PATCH` | `/api/posts/:id` | Admin | Update a post, or send only `{"status":"PUBLISHED"}`. |
| `DELETE` | `/api/posts/:id` | Admin | Delete a post and its stored featured image. |
| `POST` | `/api/uploads` | Admin | Multipart field `file`; returns `{ data: { key, url } }`. |
| `GET` | `/api/health` | Public | Database-aware health check. |
| `GET` | `/uploads/:key` | Public | Locally stored images. |

Example create request after signing in:

```bash
curl -X POST http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:3000" \
  -H "Cookie: blog_session=<session token>" \
  -d '{
    "title": "A New Story",
    "slug": "a-new-story",
    "excerpt": "A short summary that is long enough.",
    "content": "<p>Enough body content to publish.</p>",
    "featuredImage": null,
    "featuredImageKey": null,
    "status": "PUBLISHED",
    "categoryIds": [],
    "tags": ["notes"]
  }'
```

The browser dashboard uses Server Actions rather than this API.

## Image storage

The admin browser converts non-GIF uploads to WebP (max width 2000 px, quality 0.82) before sending. GIFs keep their animation. The server always verifies the magic bytes, size, and dimensions before storing the file under a dated key.

Local storage writes to `UPLOAD_DIR` (default `./public/uploads`) and serves files through `/uploads/<key>` with long-lived caching and `nosniff` headers. Cloudflare Workers use `STORAGE_DRIVER=r2` and the `MEDIA_BUCKET` binding; no S3 credentials are required. To use S3 or another S3-compatible provider (AWS S3, MinIO, Backblaze B2, etc.), set:

```dotenv
STORAGE_DRIVER=s3
S3_REGION=auto
S3_BUCKET=folio-media
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_PUBLIC_URL=https://media.example.com
S3_FORCE_PATH_STYLE=false
```

The bucket must allow public reads at `S3_PUBLIC_URL` (or sit behind a CDN). Uploads happen server-side, so browser CORS configuration is not required.

## Testing

Create `.env.test` from the committed template:

```bash
cp .env.test.example .env.test
```

Create the test database once:

```bash
createdb blogcrud_test
```

Run everything:

```bash
npm test
```

Or target a layer:

```bash
npm run test:unit
npm run test:integration
npm run typecheck
npm run lint
npm run build
```

The integration setup refuses to run unless the database name ends in `_test`, applies pending migrations automatically, and truncates only the test database between tests. Integration coverage includes draft privacy, publish/unpublish, slugs, taxonomy replacement, public search/filter/pagination, sanitization, sessions, password resets, rate limiting, and image processing. Unit coverage includes slugs, HTML sanitization, password hashing, and form validation.

## Pushing to GitHub

The repository is prepared for GitHub Actions:

- `CI` runs ESLint, TypeScript, all Vitest suites against an ephemeral PostgreSQL 17 service, and a production build on every push to `main` and pull request.
- `Deploy Cloudflare` is manually triggered. It applies production migrations, runs `cf:deploy`, and sets the Worker `SESSION_SECRET`.
- Dependabot checks npm and GitHub Actions weekly.
- `.env`, `.env.test`, `.dev.vars`, Wrangler state, build output, and local uploads are ignored.

Create the repository and push:

```bash
git add .
git commit -m "Initial commit"
gh repo create folio-blog --private --source=. --remote=origin --push
```

For the manual deploy workflow, add these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Scoped token with Workers Scripts, D1, Hyperdrive, R2, and Workers Routes access |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `PRODUCTION_DATABASE_URL` | TLS-enabled PostgreSQL URL used for `prisma migrate deploy` |
| `SESSION_SECRET` | At least 32 characters; also written to the Worker |

Replace the Hyperdrive and D1 placeholder IDs in `wrangler.jsonc` with the real IDs before the first deploy. The custom domain, DNS record, and certificate are handled automatically by the `routes` entry.

## Deploying to Cloudflare Workers

The production Worker target is `https://blog.samyambista.com.np`. The custom domain is declared in `wrangler.jsonc`:

```jsonc
"routes": [
  { "pattern": "blog.samyambista.com.np", "custom_domain": true }
]
```

When `samyambista.com.np` is in the same Cloudflare account, `wrangler deploy` creates the DNS record and TLS certificate for the subdomain automatically. No manual DNS step is needed. If a DNS record for `blog` already exists, remove it before the first deploy so Cloudflare can attach the custom domain.

The Worker uses these bindings:

| Binding | Purpose |
| --- | --- |
| `HYPERDRIVE` | PostgreSQL through a Cloudflare Hyperdrive configuration |
| `MEDIA_BUCKET` | R2 bucket for uploaded images and GIFs |
| `NEXT_INC_CACHE_R2_BUCKET` | R2 bucket for the Next.js incremental cache |
| `NEXT_TAG_CACHE_D1` | D1 table used for `revalidateTag` |
| `NEXT_CACHE_DO_QUEUE` | Durable Object queue for background revalidation |

### 1. Sign in and provision resources

```bash
npx wrangler login
npx wrangler r2 bucket create folio-blog-cache
npx wrangler r2 bucket create folio-blog-media
npx wrangler d1 create folio-blog-tag-cache
npx wrangler hyperdrive create folio-db \
  --connection-string="postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require"
```

Copy the returned D1 database ID and Hyperdrive ID into `wrangler.jsonc`, replacing the zero placeholders. The PostgreSQL database must be reachable from Cloudflare over TLS; the loopback-only Compose database is not. Use a managed PostgreSQL provider or a properly firewalled public endpoint.

### 2. Migrate and seed the production database

Run migrations from your machine against the production database:

```bash
DATABASE_URL='postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require' npm run db:deploy
DATABASE_URL='postgresql://USER:PASSWORD@HOST:5432/DB?sslmode=require' \
  ADMIN_NAME='Samyam' \
  ADMIN_EMAIL='you@example.com' \
  ADMIN_PASSWORD='<long unique password>' \
  npm run admin:create
```

The Worker itself does not read `DATABASE_URL`; Prisma connects through the `HYPERDRIVE` binding at runtime.

### 3. Set the session secret and deploy

```bash
npx wrangler secret put SESSION_SECRET
npm run cf:deploy
```

`cf:deploy` creates the D1 tag-cache table, builds the OpenNext bundle, deploys the Worker, and attaches `blog.samyambista.com.np`. Then verify:

```bash
curl -fsS https://blog.samyambista.com.np/api/health
```

To change the subdomain later, update both the `routes` pattern and the `APP_URL` variable in `wrangler.jsonc`, then redeploy. `workers_dev` is `false`, so production is served only through the custom domain.

### 4. Preview the Worker locally

```bash
cp .dev.vars.example .dev.vars
# Set SESSION_SECRET in .dev.vars.
# Set CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE in .env.
npm run cf:preview
```

The local preview reads `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` from `.env` or the shell (Wrangler does not read it from `.dev.vars`) and emulates R2, D1, and Durable Objects under `.wrangler/`. The app is available at <http://localhost:8787>. Local uploads go to the emulated R2 bucket, not `public/uploads`.

### Cloudflare Free tier caveats

Cloudflare Workers Free includes 100,000 requests/day but only **10 ms CPU per request**. Dynamic SSR and authenticated admin pages can exceed that. Watch Worker CPU metrics after launch; if public pages hit the limit, cache/ISR public reads or move the Worker to a paid plan. R2, D1, and Hyperdrive also have free quotas that should be monitored.

## Deploying to a VPS

The included Compose stack is designed for a single small server.

1. Point an `A`/`AAAA` DNS record at the server.
2. Allow inbound SSH, HTTP (80), and HTTPS (443). Do **not** open 5432 or 3000.
3. Install Docker Engine + Compose plugin.
4. Clone the repository, `cp .env.example .env`, and set:

```dotenv
APP_URL=https://blog.example.com
DOMAIN=blog.example.com
POSTGRES_PASSWORD=<long URL-safe value>
SESSION_SECRET=<long random value>
```

5. Run the app with automatic HTTPS through Caddy:

```bash
docker compose --profile edge up -d --build
```

Caddy obtains and renews certificates, proxies to the app over the private Compose network, and enforces HSTS. The app and database ports are bound to loopback, so they are not reachable from the internet.

6. Create the admin:

```bash
docker compose run --rm migrate npm run admin:create
```

7. Verify:

```bash
curl -fsS https://blog.example.com/api/health
docker compose ps
```

### Updating

```bash
git pull
docker compose build app migrate
docker compose up -d
docker compose exec app node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>{if(!r.ok)process.exit(1)})"
```

The one-shot migration service runs before the new app starts. If a migration fails, the app is not replaced.

### Backups

Back up PostgreSQL and uploaded files separately.

```bash
docker compose exec -T db pg_dump -U folio -d folio -Fc > "folio-$(date +%F).dump"
docker run --rm -v folio-blog_uploads:/data -v "$PWD":/backup alpine \
  tar czf /backup/uploads.tgz -C /data .
```

Restore the database into an empty stack:

```bash
cat folio-2026-10-29.dump | docker compose exec -T db pg_restore -U folio -d folio --clean --if-exists
```

Restore uploads:

```bash
docker run --rm -v folio-blog_uploads:/data -v "$PWD":/backup alpine \
  sh -c 'rm -rf /data/* && tar xzf /backup/uploads.tgz -C /data'
```

Keep off-server copies and test restores. Losing the uploads volume while using `STORAGE_DRIVER=local` loses images permanently.

## Managed platform deployment

You can deploy the same app to Vercel, Render, Railway, Fly.io, or any Node host.

- Use a managed PostgreSQL database (Neon, Supabase, RDS, Railway, etc.). Set `DATABASE_URL` and `APP_URL`.
- Run `npm run db:deploy` as a release/pre-deploy step. Do not run migrations from every app replica.
- Set a long random `SESSION_SECRET`.
- The default local image storage requires a **persistent disk** and writable `UPLOAD_DIR`. On ephemeral hosts, use `STORAGE_DRIVER=s3` with R2/S3.
- Vercel builds with `npm run build`; the Dockerfile is optional there.
- Render/Railway/Fly can build the included Dockerfile. Use their persistent volume for `/app/uploads` or switch to S3. Keep the migration service/step separate from the web process.

## Cloudflare Tunnel (no open inbound ports)

If the server is behind NAT or you do not want to expose ports:

1. Create a remotely managed tunnel in the Cloudflare dashboard.
2. Add a public hostname pointing to `http://app:3000`.
3. Put the tunnel token in `.env` as `CLOUDFLARE_TUNNEL_TOKEN` and set `APP_URL` to the HTTPS hostname.
4. Run:

```bash
docker compose --profile tunnel up -d --build
```

The token is a secret; treat it like a password. The app still uses the uploads volume for local storage.

## Security notes

- No default admin or demo password is created. Seeded demo content never creates users by itself.
- Sessions are random opaque tokens; only an HMAC-SHA256 hash is stored in the database. Cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Passwords use scrypt with a per-password salt and constant-time comparison.
- Login is rate limited per IP and per email identity.
- All cookie-authenticated mutations check the request origin (CSRF defense in depth).
- Rich text is sanitized server-side; scripts, event handlers, iframes, and unsafe URL schemes are stripped.
- Uploads are checked by magic bytes, size, and dimensions, and are served with `nosniff` headers. The admin browser re-encodes non-GIF files to WebP before upload.
- Security headers include CSP, HSTS in production, `X-Frame-Options: DENY`, `nosniff`, a permissions policy, and strict referrer policy.
- PostgreSQL is bound to `127.0.0.1` in Compose and is never published publicly. Use a firewall as a second layer.
- Rotate `SESSION_SECRET` to invalidate all sessions. Changing an admin password also revokes other sessions from Settings.

Before going live:

1. Replace every placeholder in `.env`.
2. Use HTTPS. Never run production on plain HTTP.
3. Create a unique admin password in a password manager.
4. Set `SEED_DEMO=false` and remove seed credentials from the server environment after bootstrapping, if you prefer.
5. Set up backups and monitoring for `/api/health`.
6. Keep dependencies updated with `npm outdated` / `npm audit` and rebuild images.

## Architecture notes

- App routes live under `app/`; public routes are in `(public)`, dashboard routes in `admin/(dashboard)`.
- Data access is split into `lib/posts/queries.ts` (reads), `lib/posts/mutations.ts` (transactional writes), and `lib/posts/cached.ts` (tagged public queries).
- Server Actions own authenticated dashboard mutations; API routes provide JSON CRUD with the same guards.
- Uploads use a small storage adapter in `lib/storage/index.ts`; local and S3 paths share validation and processing.
- Auth helpers live in `lib/auth/`; the Next.js 16 `proxy.ts` protects `/admin/*` at the edge of the request pipeline.
- Prisma migrations are committed under `prisma/migrations/`; `prisma.config.ts` configures the seed.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` / `npm start` | Production build / standalone-style Next start. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | Generate Next.js route types and run TypeScript checks. |
| `npm test` | All tests. |
| `npm run db:generate` | Regenerate Prisma Client. |
| `npm run db:deploy` | Apply committed migrations (production-safe). |
| `npm run db:migrate` | Create/apply a development migration. |
| `npm run db:seed` | Categories plus optional admin/demo content. |
| `npm run admin:create` | Create or update the first admin interactively. |
| `npm run db:studio` | Open Prisma Studio. |
| `npm run cf:build` | Build the OpenNext Worker bundle and static assets. |
| `npm run cf:preview` | Create the local D1 tag table and preview the Worker at port 8787. |
| `npm run cf:db:tag-cache` | Create the local D1 `revalidations` table. |
| `npm run cf:db:tag-cache:remote` | Create the production D1 `revalidations` table. |
| `npm run cf:deploy` | Prepare D1, build, deploy, and attach the custom domain. |

## Troubleshooting

**`P1000` / authentication failed** — the password in `DATABASE_URL` must be URL-encoded; prefer a hex password in `.env`. If Docker and host development use different URLs, keep the Compose stack’s credentials in `POSTGRES_*` and use `localhost` only in the host `DATABASE_URL`.

**`P3009` / failed migration** — inspect `docker compose logs migrate` and fix the database issue. Do not delete migration history casually. Restore a backup if needed before retrying.

**Prisma engine/OpenSSL error in Docker** — rebuild the image; it uses `node:22-alpine`, `libc6-compat`, and generates the client inside the image for the musl target.

**Login says too many attempts** — wait for the window to expire (per-IP and per-email limits). Failed attempts are intentionally not enumerated (unknown emails still perform a dummy hash).

**Admin already exists** — rerun creation with `ADMIN_UPDATE_EXISTING=true` to reset that account’s password, or use a different email.

**Images disappear after redeploy** — local storage is inside the `uploads` volume. Make sure the volume is mounted at `/app/uploads`, or switch to S3. On VPS, never use `docker compose down -v` unless you intend to delete the database and uploads.

**Upload fails** — default limit is 5 MB (`MAX_UPLOAD_BYTES`); accepted formats are JPEG, PNG, WebP, AVIF, and GIF and side lengths must be ≤ 12,000 px. Caddy raises the reverse-proxy body limit to 12 MB.

**Social preview shows localhost** — set `APP_URL` before building in Docker; metadata is captured from the build argument. Rebuild after changing the public domain.

**Cloudflare custom domain deploy fails** — the hostname must be in the same Cloudflare account as the Worker. Remove any pre-existing DNS record for that hostname, then redeploy. Verify the `routes` pattern and `APP_URL` match exactly.

**`D1_ERROR: no such table: revalidations`** — run `npm run cf:db:tag-cache` for local preview or `npm run cf:db:tag-cache:remote` for production. `cf:deploy` runs the remote command automatically.

**Worker returns 1102 or CPU-limit errors** — the Free plan allows only 10 ms CPU per request. Public SSR and admin rendering can exceed it. Cache public pages or use a paid Workers plan.

## License

Private project. Add a license before distributing.
