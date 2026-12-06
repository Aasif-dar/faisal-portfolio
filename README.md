# Faisal — graphic design portfolio

The portfolio site of Faisal, a graphic designer from Srinagar, Kashmir, with a
private dashboard for managing the work shown on it.

- **Public site:** home, work index, a page per project, about and services.
- **Dashboard** at `/admin`: projects, clients, selected work, media library,
  profile and settings. Changes appear on the public site as soon as they are
  saved.

Built with Next.js 16 (App Router, Cache Components), MongoDB Atlas with
Mongoose, Cloudinary for images, Zod validation, and shadcn/ui, React Hook
Form, TanStack Query and Sonner in the dashboard. It is meant to be hosted on
Vercel.

---

## Run it locally

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local   # then fill in the values, see below
npm run dev
```

- The site is at http://localhost:3000 and the dashboard sign-in at
  http://localhost:3000/admin/login.
- Without `MONGODB_URI`, the public site runs from the static content in
  `src/content` and the images in `public/images`. The dashboard needs the
  database.

## Environment variables

Every variable is described in [.env.example](.env.example). Put real values
in `.env.local`, which git ignores, and in Vercel. Never put them in a
committed file.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Site | Live address, no trailing slash, e.g. `https://example.com` |
| `MONGODB_URI` | Site, dashboard, scripts | Atlas connection string |
| `MONGODB_DB` | Optional | Database name, if it isn't in the connection string |
| `JWT_SECRET` | Dashboard | At least 32 random characters |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Uploads, `migrate:media` | Server-only |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | `seed:admin` only | Not needed by the site, so leave them out of Vercel |

`CLOUDINARY_UPLOAD_PREFIX` and `CLOUDINARY_DELIVERY_PREFIX` only exist for
testing against a local stand-in. Leave them unset.

---

## Deploying

The order matters. Set up the services, fill the database, then deploy, so
the first build reads the real content.

### 1. MongoDB Atlas

1. Create a cluster (the free M0 tier is enough).
2. Under **Database Access**, add a database user with a long generated
   password and the *Read and write to any database* role.
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`).
   Vercel's servers don't have fixed addresses, so the user's password is
   what protects the database.
4. Under **Connect → Drivers**, copy the connection string. Put the user's
   password into it, and add a database name after `.mongodb.net/`, for
   example `…mongodb.net/faisal-portfolio?retryWrites=true&w=majority`.
   Without a name, MongoDB uses a database called `test`.

### 2. Cloudinary

1. Create an account. Under **Settings → API Keys**, copy the cloud name,
   API key and API secret.
2. Nothing else needs setting up. Uploads are signed by the server, so no
   upload preset is needed. Images are filed under `faisal-portfolio/projects`,
   `faisal-portfolio/clients` and `faisal-portfolio/profile`.

### 3. Fill the database (from your computer)

Put the production `MONGODB_URI`, `JWT_SECRET`, Cloudinary keys and the
`ADMIN_*` values in `.env.local`, then run:

```bash
npm run seed:admin                 # creates the dashboard account
npm run migrate:content            # copies the portfolio content into MongoDB
npm run migrate:media -- --dry-run # lists the images it would upload
npm run migrate:media              # uploads them to Cloudinary
```

- **Safe to re-run.** Every script can run again: it only adds what is
  missing, never duplicates, and never overwrites edits made in the
  dashboard.
- **`migrate:content`** copies the projects, clients, categories, about text
  and services exactly as they are in `src/content`.
- **`migrate:media`** uploads the images in `public/images` and points the
  content at Cloudinary. It keeps alt text, captions and order. If it stops
  part-way, run it again to finish.
- **Afterwards**, remove `ADMIN_PASSWORD` from `.env.local`.

Keep `src/content` and `public/images`. They are what the site falls back on
without a database, and the source the migration reads.

### 4. Vercel

1. Push the repository to GitHub and import it in Vercel. The framework
   preset is Next.js; leave the build settings as they are.
2. Under **Settings → Environment Variables**, add these variables for the
   **Production** environment:
   - `NEXT_PUBLIC_SITE_URL`
   - `MONGODB_URI` (and `MONGODB_DB` if used)
   - `JWT_SECRET`
   - the three `CLOUDINARY_*` keys

   Preview deployments share whatever you give them. Leave the database out
   of Preview, or give it a separate database, so trying out a branch can't
   change the live site.
3. Deploy. The build reads the database, so the variables must be in place
   first.
4. Sign in at `/admin/login`. Then open **Settings** and add the contact
   details and social profiles. Fields left empty are hidden on the site.

---

## How changes reach the site

- **Dashboard saves.** Public pages are cached for speed. Saving in the
  dashboard clears the matching cache, so the next visitor sees the change.
- **Scripts and direct database edits.** The scripts, or edits made in Atlas,
  bypass the dashboard and don't clear the cache. Those changes appear within
  a day, or straight away after any save in the dashboard:
  - saving a project refreshes projects, clients and categories;
  - saving Settings or Profile refreshes the site details.

## Security

- **No public sign-up.** The only way to create an account is
  `npm run seed:admin`. To set a new password, put it in `ADMIN_PASSWORD` and
  run `npm run seed:admin -- --reset-password`. This also signs out every
  device.
- **Sessions.** Passwords are hashed with bcrypt. A session is a signed token
  in an HTTP-only cookie and lasts 12 hours.
- **Every request is checked.** Each dashboard page and API change checks the
  session against the database. Hiding pages in the browser is not relied on.
- **Rate limiting.** Sign-in locks for 15 minutes after 5 failed attempts for
  the same email from one address. The same lock applies after 10 failures
  for one account, or 20 from one address.
- **Secrets stay on the server.** The Cloudinary secret never reaches the
  browser; it only receives a short-lived signature for each upload.
- **Public responses.** The public API returns published work only, with no
  private fields.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks |
| `npm run seed:admin` | Create the dashboard account (`-- --reset-password` to change its password) |
| `npm run migrate:content` | Copy the static content into MongoDB (`-- --dry-run` to preview) |
| `npm run migrate:media` | Move the shipped images to Cloudinary (`-- --dry-run` to preview) |

## Where things live

| Path | Contents |
| --- | --- |
| `src/app/(public)` | Public pages |
| `src/app/admin` | Dashboard pages |
| `src/app/api` | API routes |
| `src/lib/server` | Database models, services, auth, Cloudinary |
| `src/lib/data` | Cached reads for the public pages (database, or the static fallback) |
| `src/content` | The original static content: the migration source and the fallback |
| `scripts` | Seed and migration scripts, image preparation |
