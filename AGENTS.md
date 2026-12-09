## Product Specifications

When specifications exist, use `$specs-author` for substantive work and
specification changes. Follow its shared read/reuse cadence, provisional-scenario
guidance, proportional detail, decision-based approval, and closing intent check.
The maintained procedure is `/Users/tsilva/.codex/skills/private-skills/specs-author/SKILL.md`.

## Service access

Normal commands use the configured server environment. Keep credentials server-only and out of logs, browser bundles and committed files. Preserve separate Production delivery and all transport permission checks. Read-only migration audits must inspect only permissions and the migration ledger; never apply migrations or read application rows. Provisioning requires explicit administrative review before credential reads or infrastructure changes.

Preserve the conversion kill-switch, separate Cloudflare processor credentials and hosted Production Clerk/Stripe/webhook bindings. Local verification must not dispatch documents, reset databases, create jobs or charge wallets.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
