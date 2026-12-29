# MCP Workflow Builder for Technical Consultants

## Profile case study

Technical consultants needed to work with Miro, Teams and Jira while on client calls. I built the workflow application, its React Flow canvas, the MCP server, and authentication for the connected tools. The hardest part was bringing three tool integrations into a single workflow that could be used during a call. Consultants used the canvas to see the steps and open a Jira step to work with items. Verified usage and time saved are **MISSING**. Stack confirmed for this project includes React Flow, MCP, Miro, Microsoft Teams and Jira.

## GitHub or portfolio case study

During a technical consulting call, the conversation can move between workshop notes, the client’s requested workflow and the Jira items the team needs to work on. I built a workflow application so consultants could see the relevant steps on one canvas during those calls. They could select the Jira step and work with Jira items while the conversation was still in progress.

I built the project end to end. That included the React Flow canvas, the MCP server, authentication for connected tools, and integrations for Miro, Microsoft Teams and Jira. The canvas exposed individual workflow steps. The MCP server was the integration point behind them. The most difficult part was connecting the three tools and their authentication flows so they were usable from the same workflow. Token lifecycle, provider permissions and account isolation details are **MISSING**. Those require additional evidence before describing them publicly.

Technical consultants used the workflow. Verified usage counts, the number of consultants, workflow runs and time saved are **MISSING**. Public code and a shareable recording of the original are **MISSING**.

The open demo uses synthetic Teams, Miro and Jira records through an MCP server. It shows the canvas, a Jira read, a preview of a proposed work item and a tool activity list. A demo role and a review checkbox let a viewer exercise the approval decision before generating a draft. The next original-project improvement I would make is turning a sample call transcript into proposed Jira tasks that the consultant can review on the canvas before any external write.

## README structure

- **Title and pitch** — MCP Workflow Builder for Technical Consultants. Follow a client call through Teams notes, Miro workshop context and Jira items from one canvas.
- **Live demo** — [https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app).
- **Screenshots and GIF** — `[Workflow canvas]`, `[Jira blocked and reviewed draft]`, `[Tool activity]`.
- **Architecture diagram** — React Flow canvas → web API → MCP client/server → fixture-backed adapters. Show demo role and review inputs at the drafting tool.
- **Features and tech** — Draggable React Flow nodes, tool inspector, read adapters, reviewed draft preview, in-page activity. React, React Flow, Node, MCP SDK, Zod.
- **Run** — `npm ci`, `npm run dev`. Use the stdio script to connect another MCP client.
- **What I learned** — I had to fit three integrations and their authentication into the same in-call workflow.
- **Roadmap** — Structured drafts from synthetic call transcripts. Production connections require server-resolved roles and scoped credentials.

## Demo video script · 70–85 seconds

| Time | Screen | Say |
| --- | --- | --- |
| 0–5s | Entire canvas, pointer on Jira items | “A consultant is already on the call. Why make them open three separate tools to see what to do next?” |
| 5–23s | Click Teams transcript, then Run selected tool. Repeat for Miro notes. | “I built a React Flow workflow with an MCP server behind it. The public demo uses sample adapters, so we can read a Teams call note and the corresponding Miro workshop notes without touching a real account.” |
| 23–40s | Select Jira items and run it. Show DEMO-17 and DEMO-23. | “From the same canvas, I can open the Jira step and inspect the work items. This was the interaction I built for technical consultants working through requests with clients.” |
| 40–64s | Click Jira draft. Try without review. Check review and generate a draft. Scroll to Tool activity. | “Here’s the review step I want to make explicit. Without approval, the draft is blocked. After I review the title, the demo generates a preview and records both attempts in this activity list.” |
| 64–80s | Leave the reviewed draft on screen. | “If your team needs a workflow like this, send me the tools and the first action you want to automate. I’ll scope a small implementation.” |

## Exact screenshots to capture

| Screen | Must be visible |
| --- | --- |
| Workflow canvas | All four connected nodes, Jira selected, sample-adapter label, and the Jira result with DEMO-17 or DEMO-23. |
| Draft blocked | Consultant role or Viewer role, draft title, the denied result, and the activity line. |
| Draft reviewed | Work-item title, the generated draft and acceptance criterion, plus both activity events if they fit. |

**What looks generic or inflated.** “MCP server integration” says only which protocol you used. Show the call-to-work-item path and the approval boundary. Keep unverified usage estimates out of the headline. Roles, approvals and audit storage in a production system require evidence beyond the simulated controls shown here.
