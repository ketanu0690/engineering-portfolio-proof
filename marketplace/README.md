# Real Briefs · Engineering Workbench

Four independent portfolio demos made from problems documented in public listings and community requests. The original posters did not commission these builds. All records and payment events in the demos are synthetic, and uploaded files stay in the browser.

## Briefs and working slices

| Source | Actual problem described | What this demo implements |
| --- | --- | --- |
| [Freelancer · AI Documentation Search Platform](https://www.freelancer.com/projects/ai-development/documentation-search-platform) | Staff need answers across existing documentation and uploaded files. | Browser-side retrieval across a sample document library and optional TXT/Markdown uploads, passage provenance, and a clear no-source state. The original ask also included more file types, private enterprise sources, generative AI and cloud hosting. |
| [Upwork · Support agent with human review](https://www.upwork.com/freelance-jobs/apply/Build-support-agent-that-investigates-tickets-and-drafts-responses_~022126887587226997629/) | Staff need to review, edit, approve or reject drafts informed by order evidence. | A fixture-backed support inbox, rule-based draft, editable review queue and decision log. It performs no customer messaging, refunds or cancellations. [Related Upwork approval brief](https://www.upwork.com/freelance-jobs/apply/Automation-and-API-Integration-for-cross-application-approvals_~022128870745345774573/) |
| [Freelancer · Razorpay verification issue](https://www.freelancer.com/projects/rest-api/fix-razorpay-payment-verification) | The buyer describes signature failures and inconsistent order status. | Browser sandbox with raw-input HMAC verification via Web Crypto, matching captured-payment fields and an in-memory event ledger. A signed fixture changes order state once; replay and modified data add zero state changes. See [Razorpay webhook guidance](https://razorpay.com/docs/webhooks). |
| [itch.io · Browser Plays in project totals](https://itch.io/t/7472690/request-add-a-column-for-browser-plays-in-dashboard-project-totals) | A creator wants to compare browser plays across projects and choose visible columns. | React dashboard with optional normalized CSV import, project and month filters, Browser Plays toggle, matching totals and filtered CSV. The same filter state is used in the table, metrics and export. [Related Freelancer dashboard brief](https://www.freelancer.com/projects/full-stack-development/full-stack-interactive-dashboard-app) |

The payment demo uses a public synthetic fixture key. A merchant implementation needs a server-held secret, protected endpoints, durable transaction and idempotency storage, reconciliation, and provider test-mode verification. The demo does not handle real funds or store merchant events.

## Run from the repository root

```sh
npm ci
npm run dev
node --test marketplace/check.test.mjs
npm run build
```

Open [http://localhost:5173/marketplace/](http://localhost:5173/marketplace/) and choose a brief. The existing Workbench and this gallery build together. On Vercel, the gallery is available at `/marketplace/` when this release is deployed.

- **Docs** — Ask when AHU 3 filters should be replaced, open the citation, then try the unsupported question.
- **Support** — Open the duplicate-charge ticket, inspect the order, edit the draft, and make a reviewer decision.
- **Payments** — Deliver a signed capture, replay the same event, and send modified bytes. The state-change count stays at one.
- **Dashboard** — Enable Browser Plays, choose Monsoon Tactics and December 2026, then export the two rows totaling 289 plays.

## Reels

Four 24-second vertical reels show the problem first, what was built, and evidence from the functioning demo. Cuts and graphic changes land every second. The proof captions persist across several visual changes when they need reading time. The slower bed is original music generated for this release. Character artwork from the Work Prints series frames the scenes.

Run the source renderer with Node 22+ and FFmpeg:

```sh
npm ci --prefix marketplace/production
node marketplace/production/render.mjs docs docs-reel.mp4
```

Use `support`, `payments` or `dashboard` for the other cuts. The editable reel script and motion code are in `marketplace/production/`. The supplied source screenshots were recorded from the running gallery.
