# Engineering Workbench

Run a consultant workflow over MCP, trace an engineering-document answer to its source, and inspect sample drawing extraction runs.

**Live demo** — [https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app) · **Drawing Review API** — [https://engineering-drawing-api-ketanu0690s-projects.vercel.app](https://engineering-drawing-api-ketanu0690s-projects.vercel.app) (synthetic sample data; try `/health` and `/api/drawings?status=review&pageSize=2`).

The public demos use synthetic data. The project proof files describe Ketan Upadhyay’s reported work separately from what is implemented in this repository.

| Demo | Try it | Case study and demo script |
| --- | --- | --- |
| Consultant workflow | Read a Jira fixture. Try to generate an unapproved draft, then approve and retry. | [MCP Workflow Builder](proof/mcp-workflow.md) |
| Document Q&A | Ask about cable tray clearance. Open the returned citation. | [Document Q&A](proof/document-qa.md) |
| Drawing analytics | Choose Depot Retrofit and Needs review. Compare the totals with the rows. | [React Analytics Dashboard](proof/react-analytics.md) |
| Drawing Review API | Query the ASP.NET Core API by project and status. | [ASP.NET Core API](proof/aspnet-api.md) |

**Real marketplace briefs** — four independent portfolio demos built from public Freelancer, Upwork, Razorpay-related and itch.io briefs, with synthetic data and no real payments: [case studies and reels](marketplace/README.md) · [live gallery](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app/marketplace/).

**Split My App** — a notes-first trip expense splitter with a Goa sample, receipt OCR and a 32-second demo: [app and source](split-my-app/README.md) · [demo video](split-my-app/public/Split-My-App-Demo.mp4).

**Stock Preflight** — an inventory CSV review demo that catches duplicate SKUs, negative stock and missing prices before import, with synthetic samples and a 30-second demo: [app and source](stock-preflight/README.md) · [demo video](stock-preflight/public/Stock-Preflight-Working-Demo.mp4).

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
