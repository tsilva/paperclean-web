# Production delivery

A successful `CI` run on `main` triggers `.github/workflows/production-delivery.yml`.
It pins each shared workflow to a reviewed commit. After the exact-commit
check and secret scan, `production-delivery.yml` runs in sync-only mode.
It reads `PAPERCLEAN_CONVERSION_ENABLED` from the root of the PaperClean
Production project in Infisical and delivers it as a private Vercel Secret.
Keep conversion disabled unless a change is approved. The separately pinned
`production-sentry-fleet-prebuilt.yml` builds the same commit, verifies the
staged deployment and promotes it unless staging alone was requested.
Automatic Vercel Git deployments stay disabled.

Automatic delivery accepts only successful main-push CI from this repository,
for the same SHA as the delivery run and the current head of `main`. The CI
workflow path, immutable repository IDs, run ID and rerun attempt are checked
again against GitHub before secret access. Failed, cancelled, forked, stale or
superseded runs cannot deploy. Manual and secret-change relay dispatches remain
available, but fail immediately if the latest exact-commit CI is not already
successful. CI artifacts and caches are not imported into the trusted sync job.

Infisical remains the source of application secrets. The shared GitHub reader has Viewer access to the assigned production vaults, and the completed rollout requires its server-side OIDC policy to match the exact approved reusable workflow revision, caller repository IDs, owner ID, main branch and Production context. The trusted `apps.json` selects the source vault and destination from the immutable caller repository ID; app files and inputs cannot change that mapping. The reader itself can access all assigned vaults inside the trusted job. The Infisical reader token stays in the trusted job, which sends the allowlisted values only to their configured Production destination. The Vercel deployment credential remains in this repository's GitHub Production environment.

The shared [trust contract](https://github.com/tsilva/.github/blob/main/.github/actions/production-delivery/README.md) are authoritative. Source/destination mappings, credential handling and boundary tests are maintained centrally; no app code executes in the privileged job.

The workflow does not run on pull requests or forks, export `.env` files, upload secret artifacts, delete secret variables, or change preview/development variables. All required source keys and destination targets are checked before writes. Failed CI or sync prevents deployment. Existing production remains live on failure.

Automatic secret-change delivery uses a standalone Cloudflare Worker with a private GitHub App, independent of application deployments. Each vault's signed General webhook is restricted to `prod`, `/`, and `secrets.modified`. The relay receives event metadata and never fetches application secrets. It verifies raw-body HMACs and timestamps, stores pending routing metadata durably, coalesces bursts and retries dispatches during GitHub outages. A per-repository installation token starts only the fixed entry workflow on `main`. The relay endpoint is `https://production-deployment-relay.tsilva-production-delivery.workers.dev/infisical`. Webhook activation and per-app live verification are required before calling the automatic path operational.

Use **Actions → Production delivery → Run workflow → main** to recover after fixing a failed workflow. A relay acknowledgement confirms durable acceptance, and a GitHub dispatch acknowledgement confirms only that the run was accepted. Neither confirms deployment success. There is no polling schedule. Deployment credentials expire after one year and need rotation before expiry.

Native Infisical syncs are disabled after this workflow has successfully replaced them. Updating a deployment credential in GitHub does not replace application keys in Infisical.

Production delivery classifies public settings through the pinned `configNames` list; all other allowlisted values remain write-only Secrets. Vercel’s Require Separate Values policy stays enabled: real Production secrets must differ from non-production values. Existing variables are updated by their exact Production IDs. A legacy Secret explicitly listed as public configuration is replaced only in Production because Vercel cannot convert it to Config in place; Preview and Development rows are preserved. Provider responses and credential values are never logged. A failed sync holds deployment; rerun delivery after fixing the named key at its source.

## Frontend startup

The wallet button and amount chooser are available without loading the checkout
UI. Checkout components warm when the wallet opens; Stripe initialization still
requires the existing configuration and wallet interaction. Session creation and
confirmation remain in their existing authenticated flow.

## Staging a prebuilt deployment

Use **Actions → Production delivery → Run workflow → main** with **stage_prebuilt** selected to build and verify a Vercel deployment while production domains keep serving the live release. Leave the option clear for a production delivery.

The GitHub Production variable `VERCEL_PUBLIC_BUILD_OVERRIDES` holds the explicitly public build values whose Vercel rows are non-readable. Update the public copies when changing those frontend settings.

## Neon transport

The server-side Neon HTTPS client prefers hybrid `X25519MLKEM768` key
exchange and allows `X25519` fallback. Certificate and hostname verification
remain enabled. This preference applies to Neon database URLs.

## Sentry release monitoring

The Production build supplies `NEXT_PUBLIC_SENTRY_DSN` from public Config. The shared workflow seals browser source maps, then uploads them to `tsilva/paperclean` under the exact deployment commit using the trusted Production job. Promotion requires Sentry to confirm the upload. The app build and Vercel runtime never receive the upload key.

## Provider-managed Production bindings

The owner approved the following exceptions for this project's Production
environment on 2026-12-16. The integration owns provisioning and rotation.
Keep these bindings outside the Infisical sync. Review any new key or change
of scope separately. The approval covers only the names listed here.

### Neon

Vercel's Neon integration supplies these Production-only bindings. Treat the
entire set as private, including connection metadata bundled with credentials.
The application’s unprefixed database credentials remain under Infisical
delivery. The integration owns only the prefixed aliases below.

- `NEON_PROD_AWS_ACCESS_KEY_ID`
- `NEON_PROD_AWS_ENDPOINT_URL_S3`
- `NEON_PROD_AWS_REGION`
- `NEON_PROD_AWS_SECRET_ACCESS_KEY`
- `NEON_PROD_DATABASE_URL`
- `NEON_PROD_DATABASE_URL_UNPOOLED`
- `NEON_PROD_NEON_AI_GATEWAY_BASE_URL`
- `NEON_PROD_NEON_AI_GATEWAY_TOKEN`
- `NEON_PROD_NEON_AUTH_BASE_URL`
- `NEON_PROD_NEON_DATA_API_URL`
- `NEON_PROD_NEON_PROJECT_ID`
- `NEON_PROD_PGDATABASE`
- `NEON_PROD_PGHOST`
- `NEON_PROD_PGHOST_UNPOOLED`
- `NEON_PROD_PGPASSWORD`
- `NEON_PROD_PGUSER`
- `NEON_PROD_POSTGRES_DATABASE`
- `NEON_PROD_POSTGRES_HOST`
- `NEON_PROD_POSTGRES_PASSWORD`
- `NEON_PROD_POSTGRES_PRISMA_URL`
- `NEON_PROD_POSTGRES_URL`
- `NEON_PROD_POSTGRES_URL_NON_POOLING`
- `NEON_PROD_POSTGRES_URL_NO_SSL`
- `NEON_PROD_POSTGRES_USER`
- `NEON_PROD_VITE_NEON_AUTH_URL`

### Stripe

The owner approved Stripe as the provider of `STRIPE_PUBLISHABLE_KEY`.
This public key targets Production, Preview and Development. It is the only
Stripe binding in the Production exception list.

The private `STRIPE_MCP_KEY` is managed by Stripe and restricted to
Development with owner approval. PaperClean’s application and delivery
workflows do not use it. After reconnecting Stripe, verify that this key
still targets Development alone. Treat any Production or Preview binding
as a scope regression. Changes to Vercel targets apply to new deployments.

Production checkout and webhooks use `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` from
Infisical. The integration also supplies the checkout secret and public
key for Preview and Development. Preserve these bindings when changing
MCP access.

#### Verify a change to the MCP key’s scope

1. Check Vercel’s variable names and targets without decrypting values.
   Confirm that only Development receives `STRIPE_MCP_KEY` and that the
   Production delivery allowlist excludes it.
2. Run Production delivery after the scope change. Verify successful CI
   for the exact commit on `main` and confirm that the Production hostname
   points to the new, ready deployment.
3. Recheck the Production inventory after promotion. Confirm that the MCP
   key is absent and all three application Stripe settings are present.
   A rollback to a deployment built before the scope change can restore
   the previous environment.

## Protected delivery through Cloudflare

Keep Vercel Authentication enabled on `paperclean.tsilva.eu`.
The repository is public, but the deployed app requires Vercel sign-in.
Set both `Cloudflare-CDN-Cache-Control` and `CDN-Cache-Control` to
`no-store` on every path in `vercel.json`, including static files.

After deployment or rollback, request `/` and a same-origin path twice without
cookies or redirect following. Both must redirect to Vercel SSO with
`Cache-Control: no-store`. Reject a cache hit, a challenge or public content.

## Public assets behind a protected application

Keep Vercel Authentication enabled on all deployments. The shared release
workflow publishes the following files to `assets-paperclean.tsilva.eu`
using immutable release URLs. Next.js browser chunks, styles, fonts and the built-in brand and comparison images are public.
Keep all uploaded documents and outputs private.

Require matching asset hashes, CORS and cache headers before promotion.
After deployment or rollback, verify signed-in rendering and CDN cache hits.
Signed-out visits to the app must still redirect to Vercel SSO with
`no-store` and no shared cache hit. Retain prior assets for rollback.
