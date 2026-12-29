# Engineering Portfolio Proof

Four selected projects by Ketan Upadhyay, each with a runnable demo or local sandbox, source in this repository, and synthetic sample data — no client data, no real payments, and no invented metrics.

## Flagship projects

### 1. MCP Consultant Workflow

**Business problem:** an AI assistant that can call workplace tools can also take the wrong action. Teams need a review step before a proposed action is written anywhere, and a clear record of what was allowed or denied.

**Verified proof:** a React Flow workspace over sample Teams, Miro, and Jira tools. Read a Jira fixture, try to generate an unapproved draft (denied), then approve and retry (allowed), and inspect the tool activity. The canvas calls the real MCP tool protocol over linked in-memory transports; the adapters return fixtures, not live integrations.

- Live demo: https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app
- Case study: [proof/mcp-workflow.md](proof/mcp-workflow.md)
- Demo video (32 seconds): [public/portfolio-reels/MCP-Consultant-Workflow.mp4](public/portfolio-reels/MCP-Consultant-Workflow.mp4)

### 2. Engineering Document Q&A

**Business problem:** an answer about an engineering document is only useful if an engineer can check it against the source passage instead of trusting the model.

**Verified proof:** ask about cable tray clearance in the live demo and open the returned citation to the exact passage, with page and section. The public demo uses a small synthetic corpus and an extractive, locally indexed search; it can abstain when matching evidence is insufficient. The original project used OpenSearch.

- Live demo: https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app
- Case study: [proof/document-qa.md](proof/document-qa.md)
- Screenshot: [screenshots/Document-Citation.png](screenshots/Document-Citation.png)

### 3. ASP.NET Core Payment Events

**Business problem:** payment providers retry webhook deliveries. If a repeated signed event updates an order again, the order state is wrong; the update must happen once, including across a process restart.

**Verified proof:** a local ASP.NET Core sandbox in [payment-events/](payment-events/README.md) with a synthetic signing key, test data, and file-backed state. Deliver the signed sample event, retry the same event, restart the process, and deliver it again — the order stays paid and the update count remains one. This sandbox is deliberately not deployed publicly; run it on localhost only.

- Source and run instructions: [payment-events/README.md](payment-events/README.md)
- Demo video (32 seconds, real process restart): [public/portfolio-reels/ASP-NET-Core-Payment-Events.mp4](public/portfolio-reels/ASP-NET-Core-Payment-Events.mp4)

### 4. Split My App

**Business problem:** group trip expenses get mixed with personal purchases, and splitting from chat notes by hand is error-prone.

**Verified proof:** a notes-first trip expense splitter with a Goa sample and receipt OCR. Shared expenses are split across the group while personal purchases stay out of the group bill.

- Live demo: https://split-my-app-ketanu0690s-projects.vercel.app
- App and source: [split-my-app/README.md](split-my-app/README.md)
- Demo video (32 seconds): [split-my-app/public/Split-My-App-Demo.mp4](split-my-app/public/Split-My-App-Demo.mp4)

## More in this repository

- **Drawing analytics and Drawing Review API** — inspect sample drawing extraction runs in the [live Workbench](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app) and query the ASP.NET Core API at https://engineering-drawing-api-ketanu0690s-projects.vercel.app (synthetic sample data; try `/health` and `/api/drawings?status=review&pageSize=2`). Case studies: [React Analytics Dashboard](proof/react-analytics.md) · [ASP.NET Core API](proof/aspnet-api.md).
- **Real marketplace briefs** — four independent portfolio demos built from public Freelancer, Upwork, Razorpay-related and itch.io briefs, with synthetic data and no real payments: [case studies and reels](marketplace/README.md) · [live gallery](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app/marketplace/).
- **Stock Preflight** — an inventory CSV review demo that catches duplicate SKUs, negative stock and missing prices before import, with synthetic samples and a 30-second demo: [app and source](stock-preflight/README.md) · [demo video](stock-preflight/public/Stock-Preflight-Working-Demo.mp4) · [live demo](https://stock-preflight-ketanu0690s-projects.vercel.app).

The public demos use synthetic data. The project proof files describe Ketan Upadhyay's reported work separately from what is implemented in this repository.

## Run the React demo

With Node.js 22.12+ installed, run the following from the repository root.

```bash
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The demo runs with zero credentials. Its Teams, Miro and Jira adapters return fixtures. Drafting returns a preview in memory. The role picker simulates policy inputs and should be replaced with authenticated role resolution before any real integration.

For a production build, use `npm run build` followed by `npm start`. Vite builds the browser app and the Node server serves the app and API. On an HTTPS-capable Node host, set its assigned `PORT` and `HOST=0.0.0.0`. Verify `/api/health` plus the full workflow, then add the live URL. A static-only host cannot run these API routes.

## Connect an MCP client

Run `npm run mcp` for manual use. For an MCP client's stdio configuration, point it directly to the script to keep stdout clear for protocol messages.

```json
{
  "mcpServers": {
    "consultant-workflow": {
      "command": "node",
      "args": ["/absolute/path/to/engineering-workbench/server/stdio.mjs"]
    }
  }
}
```

## Run the ASP.NET Core API

With the .NET 10 SDK installed, run this from the repository root.

```bash
dotnet run --project dotnet-api --urls http://127.0.0.1:5080
curl -fsS 'http://127.0.0.1:5080/api/drawings?status=review&pageSize=2'
curl -fsS 'http://127.0.0.1:5080/api/drawings/D-249'
```

The ASP.NET service and the Node dashboard read the same synthetic fixture. They can run independently.

## Architecture

```mermaid
flowchart LR
  UI["React + React Flow"] --> WEB["Node web API"]
  WEB --> MCP["MCP server"]
  WEB --> DOC["Passage search"]
  WEB --> DATA["Sample drawings"]
  NET["ASP.NET Core API"] --> DATA
  MCP --> TOOLS["Teams, Miro and Jira fixtures"]
```

- The canvas calls the real MCP tool protocol over linked in-memory transports. A separate stdio entry point supports external MCP clients.
- The document demo returns an exact, locally indexed passage with a page and section citation. It can abstain when it has insufficient matching evidence. It demonstrates the citation interaction with a small extractive sample. The original project used OpenSearch.
- The drawing dashboard recalculates counts and the daily chart from the same filtered rows shown in the register. The API example adds server-side filtering, pagination and lookup.
- Approval decisions in the demo come from sample role inputs. Tool activity is in-page state. The demo has no live integrations, external write credentials, persistent audit store, or upload pipeline for client documents.

## Deploy on Vercel

Import this repository into two Vercel projects.

| Project | Root directory | Preset | Production check |
| --- | --- | --- | --- |
| Engineering Workbench | Repository root | Vite | `GET /api/health`, plus the workflow, citations, and drawing views |
| Drawing Review API | `dotnet-api` | Container | `GET /health` and `GET /api/drawings?status=review&pageSize=2` |

The Vite build serves the React UI and routes same-origin API requests to the Express function. The container runs the ASP.NET Core API. Both services use the same checked-in synthetic drawing fixture. Neither deployment needs provider credentials or environment configuration.

## Verify

```bash
npm run check
npm run build
dotnet build dotnet-api
dotnet build payment-events
```

The checks cover a supported question, a question without evidence, rejected draft paths, a reviewed draft, and tool discovery and execution from a separate stdio MCP client.

## Screenshots

![Consultant workflow canvas with Jira sample results](screenshots/MCP-Workflow.png)

![Engineering document answer with its cited passage highlighted](screenshots/Document-Citation.png)

See also [draft approval and activity](screenshots/MCP-Draft-Review.png), [a question without a supporting passage](screenshots/Document-No-Evidence.png), and the [drawing review queue](screenshots/Drawing-Review-Queue.png). The proof files include recording scripts and shot lists.

## Roadmap

1. Write a typed, source-linked work-item draft from a synthetic transcript and show the fields a consultant can edit.
2. Add a small labeled citation evaluation set and document the scoring method before reporting results.
3. If real providers are needed, resolve the actor and permissions on the server, then add scoped connections and an audit store.
