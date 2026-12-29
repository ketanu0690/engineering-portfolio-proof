# React Analytics Dashboard for Drawing Review

## Profile case study

I’ve built React dashboards used by engineering teams. The original dashboard’s name, users, filters, hardest technical decision and measured impact are **MISSING**. In the public drawing-review demo, an engineering lead can filter synthetic extraction records by project and status, see the totals update, and check the corresponding rows. The counts, daily chart and table all use the same filtered records. Stack for the public demo includes React and a JSON API serving sample drawing runs.

## GitHub or portfolio case study

A reviewer looking at a set of drawing extraction runs needs to answer two practical questions. Which drawings still require review? Which drawing and sheet should I open next? The public drawing-review dashboard turns those questions into a small workflow. It shows a register of synthetic extraction runs for a depot retrofit and a clinic expansion. A reviewer can filter the view by project and review status, then check the resulting daily counts and record list.

The main design choice in the demo is to compute totals and trends from the same filtered rows the register displays. After selecting Depot Retrofit and Needs review, for example, a user can reconcile the headline count directly against the visible drawing IDs. The dashboard distinguishes drawings parsed from drawings awaiting review. It gives each record a sheet reference, date, status and count of extracted fields so someone can identify the next item to inspect. An empty match gets an explicit message instead of a stale table.

My verified professional claim is that I built React dashboards used by engineering teams. Screenshots, a shareable link, actual usage figures and the original dashboard-specific technical decisions are **MISSING**. I also publicly report a separate Autodesk drawing-extraction result of 98%+ accuracy across 10,000+ drawings. I have not supplied the accuracy definition or evaluation method. The synthetic dashboard does not measure extraction accuracy or establish a relationship to a particular internal dashboard.

The demo stack is React with a Node JSON endpoint supplying sample drawing records. A separate ASP.NET Core API demonstrates server-side access to the same fixture. My next step would be a drawing detail view showing the field a human flagged, how it was corrected, and the reason it entered the review queue.

## README structure

- **Title and pitch** — React Analytics Dashboard for Drawing Review. Filter synthetic drawing runs and see exactly which sheets still need review.
- **Live demo** — [https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app).
- **Screenshots and GIF** — `[Dashboard overview]`, `[Needs review filter]`, `[Empty state]`.
- **Architecture diagram** — JSON fixture → Node API → React filters → one set of matched rows → counts, trend and register.
- **Features and tech** — Project and status filters, daily counts, accessible table, empty state, React and JSON.
- **Run** — `npm ci`, `npm run dev`, choose Drawing analytics.
- **What I learned from the demo** — A buyer can check the KPI when it matches concrete records shown below it.
- **Roadmap** — Reviewer drill-down with failed fields and a clear reason code, then collect feedback from an engineering reviewer.

## Demo video script · 60–75 seconds

| Time | Screen | Say |
| --- | --- | --- |
| 0–5s | Drawing analytics, full dashboard | “Can an engineering lead go from a dashboard number to the exact sheet they need to review?” |
| 5–21s | Show the counts, daily chart and first rows | “This is a sample drawing extraction register. The dashboard shows how many drawing records are in the register, which parsed, and which are waiting for review. The records are synthetic.” |
| 21–39s | Set Project to Depot Retrofit and Status to Needs review | “I’ll filter to Depot Retrofit and then Needs review. The counts and daily trend update immediately. The table shows the same records, so I can see the drawing ID and sheet that need attention.” |
| 39–58s | Open the scroll area or point at D-242 and D-249 | “A reviewer can start with the actual record. The next interaction I’d build is a detail view that explains which field caused a review flag and what the engineer should check.” |
| 58–71s | Leave the filters and table visible | “If your team has an engineering report people still reconcile by hand, send me the source data and the decision they need to make.” |

## Exact screenshots to capture

| Screen | Must be visible |
| --- | --- |
| Overview | Sample-data label, both filters, all three counts, daily chart and register header. |
| Review queue | Depot Retrofit and Needs review filters, matching total, D-242 and D-249, plus sheet and status columns. |
| Small-screen check | Project and Status controls, all counts, and enough of the horizontally scrollable table to see the first column. |

**What looks generic or inflated.** A chart gallery doesn’t prove you understand the work. Show a believable review decision, the corresponding sheet IDs and a consistent total. Do not claim that synthetic sample counts describe Autodesk activity.
