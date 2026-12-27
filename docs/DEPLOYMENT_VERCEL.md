# Deploying the Web App on Vercel's Free Plan

This guide puts the web app on Vercel's Hobby plan, next to the backend on Render's free plan (the backend repository's `docs/deployment-render.md`). Both run in Singapore.

| Part | Service | Free-plan limit that matters |
| :--- | :--- | :--- |
| Web app | Vercel Hobby | Non-commercial use only. Functions run up to 300 seconds. One function region. |
| Shared refresh store | Upstash Redis (free) | A monthly command allowance; each sign-in refresh uses a few commands. |

Plan limits change; check each provider's pricing page. Before real patients and payments, move to Vercel Pro (Hobby does not allow commercial use).

**Why Upstash is required.** Vercel runs the app on many instances at once. The backend's refresh tokens are single use: if two instances send the same token, the backend takes the second as a stolen copy and ends the session. The app therefore shares each rotation through Upstash Redis: one instance rotates, the others wait for its result. The store sees only a hash of the token and an encrypted result (ADR-3 in [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md)). On Vercel the app refuses to start without it.

**The backend still sleeps.** Vercel keeps the web app awake, but Render's free backend sleeps after 15 minutes without requests and takes about a minute to wake. The web app waits up to 90 seconds for the backend, so the first request after a quiet spell is slow rather than failing. To avoid that, see [Keeping the backend awake](#keeping-the-backend-awake).

---

## 1. Upstash Redis

1. Sign up at upstash.com → *Redis → Create database*.
2. Name `divish-sessions`, region **AP-Southeast-1 (Singapore)**, free plan. Eviction can stay off: keys expire on their own within 30 seconds.
3. Open the database → *REST API* section. Note `UPSTASH_REDIS_REST_URL` (`https://….upstash.io`) and `UPSTASH_REDIS_REST_TOKEN`. Use the full-access token, not the read-only one.

## 2. Create the Vercel project

1. Sign up at vercel.com with GitHub, and allow it access to `Telemedicine-Frontend`.
2. *Add New → Project*, import `Telemedicine-Frontend`.
3. **Project Name** decides the address: `divish-telemedicine` gives `https://divish-telemedicine.vercel.app` if that name is free. Note the address; the settings below need it.
4. Framework preset: **Next.js** (detected). Leave the build command, output directory and install command as they are. The Node.js version comes from `engines` in `package.json` (22).
5. Open *Environment Variables* before deploying and add these, for **Production**:

| Name | Value |
| :--- | :--- |
| `API_BASE_URL` | `https://divish-api.onrender.com` |
| `NEXT_PUBLIC_APP_URL` | The project address, e.g. `https://divish-telemedicine.vercel.app` |
| `NEXT_PUBLIC_WS_BASE_URL` | `wss://divish-api.onrender.com` |
| `NEXT_PUBLIC_SMS_ENABLED` | `false` |
| `SESSION_COOKIE_SECURE` | `true` |
| `CSP_CONNECT_ORIGINS` | `https://<account-id>.r2.cloudflarestorage.com wss://<project>.livekit.cloud https://<project>.livekit.cloud` (space separated) |
| `UPSTASH_REDIS_REST_URL` | From step 1 |
| `UPSTASH_REDIS_REST_TOKEN` | From step 1. Mark it **Sensitive**. |

   Use the backend's real address if Render gave it another name. The R2 endpoint is the backend's `S3_PUBLIC_ENDPOINT`; the LiveKit project is the one in its `LIVEKIT_PUBLIC_URL`.

6. *Deploy*.

`NEXT_PUBLIC_` values are written into the browser code at build time. After changing one, redeploy (*Deployments → ⋯ → Redeploy*); a new value alone changes nothing.

## 3. Project settings

1. **Region.** [vercel.json](../vercel.json) sets `sin1` (Singapore), next to the backend and the database. Check *Settings → Functions → Function Region* shows Singapore.
2. **Build production only.** *Settings → Git → Ignored Build Step → Only build production*. Preview deployments of other branches get their own addresses, which the backend and the Origin check do not accept, so they would not work anyway.
3. **Production branch** is `main` (*Settings → Git*). Every merge to `main` through `deploy → staging → main` deploys.

## 4. Point the backend and storage at the app

1. **Render** → `divish-api` → *Environment*: set `APP_PUBLIC_URL` and `CORS_ORIGIN` to the Vercel address (no trailing slash). Saving redeploys. Email links then open the app, and browsers may open the chat socket.
2. **Cloudflare R2** → bucket → *Settings → CORS policy*: put the Vercel address in `AllowedOrigins`:

   ```json
   [
     {
       "AllowedOrigins": ["https://divish-telemedicine.vercel.app"],
       "AllowedMethods": ["GET", "PUT"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

## 5. Check the deploy

1. Open the address. The home page loads with no console errors (DevTools → Console).
2. Sign in as the administrator created with the backend's `create-admin`. The app opens `/admin/security` until two-step sign-in is on.
3. Register a patient. The verification email (Brevo) links to the Vercel address.
4. As a patient, upload a file in a consultation. In DevTools → Network the `PUT` to `r2.cloudflarestorage.com` answers 200.
5. Join a test call. The browser connects to `wss://<project>.livekit.cloud`.
6. Stay signed in for more than 15 minutes, then open a page. The session continues: the refresh went through. In Upstash's *Data Browser*, `divish:refresh:result:…` keys appear and expire within 30 seconds.

## Keeping the backend awake

Optional. A free scheduler such as cron-job.org can call `https://divish-api.onrender.com/healthz` every 14 minutes, so the backend never sleeps.

The cost: an always-awake service uses about 744 of the free 750 instance hours a month, so no other free Render web service can run in the same workspace. Without it, accept a slow first request after quiet periods.

## Troubleshooting

| Symptom | Likely cause |
| :--- | :--- |
| Every page answers 500; the function log says `UPSTASH_REDIS_REST_URL … required on Vercel` | The Upstash variables are missing, or set for another environment than Production |
| Signing in fails with "origin" or 403 on every form | `NEXT_PUBLIC_APP_URL` is not the address in the browser bar. Fix it and redeploy |
| The first request after a while takes about a minute | The backend was asleep. Keep it awake (above) |
| Users are signed out after about 15 minutes | Refresh rotation is not shared. Check the function log for `Shared refresh store unreachable` and the Upstash token |
| Uploads fail in the browser | R2 CORS does not list the Vercel address, or `CSP_CONNECT_ORIGINS` lacks the R2 endpoint (the console names the blocked address) |
| Chat does not connect | `NEXT_PUBLIC_WS_BASE_URL` is wrong, or the backend's `CORS_ORIGIN` does not include the Vercel address |
| Calls do not connect | `CSP_CONNECT_ORIGINS` lacks the LiveKit `wss://` and `https://` origins |
| Email links open the wrong site | The backend's `APP_PUBLIC_URL` |
