# ASP.NET Core Drawing Review API

## Profile case study

This standalone ASP.NET Core API demo was created for querying synthetic engineering drawing records. It filters by project and review status, validates pagination inputs, returns consistent pages and looks up a drawing by ID. I sorted results by date and ID before slicing pages, so rows with the same date have a defined order. The demo uses C# and ASP.NET Core with a JSON fixture. The earlier API backend’s scope, users, database, technical decisions and results are **MISSING**.

## GitHub or portfolio case study

An engineering dashboard should be able to ask for one subset of the drawing register without downloading every record and guessing which rows belong in the view. The public Drawing Review API exposes a small read-only contract for that workflow. It returns a page of sample records, filtered by project and drawing status, with a total for the filtered set. A second endpoint returns an individual drawing record by its identifier. A health endpoint gives a quick check that the process is available.

The implementation uses ASP.NET Core minimal APIs and C#. Routes validate status and pagination before applying filters. A deterministic sort puts newer dates first and uses the drawing ID to break ties. The filter is applied before page counts and slicing. This prevents the total from describing a different set of rows than the page. Missing drawings return 404 and unsupported inputs return 400. The choices are visible and easy to demonstrate with sample requests.

The API and the React drawing dashboard both use the same checked-in synthetic data. The demo API reads the fixture into memory. It needs no database or provider credentials to run. A future SQL Server or EF Core implementation could move filtering and pagination into the database, but this demo currently uses neither. It makes no throughput or performance claim.

The description of the older ASP.NET Core API Backend project is **MISSING**, including what it solved, who used it, what I owned, which libraries it depended on and what result it achieved. The public demo can establish how I design a narrow API contract and handle invalid inputs. It cannot establish the production behavior of a system that has not been described. The next improvement I would make is testing the contract against database-backed ordering and concurrent data changes.

## README structure

- **Title and pitch** — ASP.NET Core Drawing Review API. Page through engineering drawing records with a predictable, review-friendly API contract.
- **Live demo** — [https://engineering-drawing-api-ketanu0690s-projects.vercel.app](https://engineering-drawing-api-ketanu0690s-projects.vercel.app).
- **Screenshots and GIF** — `[Filtered JSON response]`, `[400 validation]`, `[404 lookup]`.
- **Architecture diagram** — HTTP client → minimal API → validation → filtering and sorting → JSON response, backed by a synthetic fixture.
- **Features and tech** — Health, project/status filter, pagination, lookup by ID, C#, ASP.NET Core, .NET 10.
- **Run** — `dotnet run --project dotnet-api --urls http://127.0.0.1:5080`.
- **What I learned from the demo** — Page ordering, filters and the meaning of the total must agree for a review queue.
- **Roadmap** — Document the contract with an OpenAPI description, add a persistence adapter only for a real need, and measure query behavior with a known dataset.

## Demo video script · 65–80 seconds

| Time | Screen | Say |
| --- | --- | --- |
| 0–5s | Terminal with the filtered URL visible | “If a dashboard requests page two, how does your API keep the drawing register in a predictable order?” |
| 5–25s | Request `GET /api/drawings?status=review&pageSize=2` | “This is an ASP.NET Core read API over synthetic drawings. I’m asking for drawings awaiting review, two at a time. The response has the page number, page size, filtered total and the actual items.” |
| 25–41s | Request `GET /api/drawings?status=review&pageSize=2&page=2` | “I filter before counting and page after sorting by date and drawing ID. That makes the order reproducible for the same set of records.” |
| 41–60s | Request `?pageSize=0` and a nonexistent drawing ID with `curl -i` | “The API returns a 400 for invalid pagination and a 404 when the drawing doesn’t exist. The caller gets a response it can handle directly.” |
| 60–75s | Return to the valid response | “If you need an API behind a React dashboard, send me the record shape and one real query. I’ll help define a narrow first endpoint.” |

## Exact screenshots to capture

| Screen | Must be visible |
| --- | --- |
| Filtered page | Request URL, HTTP 200, `page`, `pageSize`, `total` and both returned items. |
| Deterministic paging | Page 1 and Page 2 requests with the same filter and page size, plus the drawing IDs. |
| Error contract | Invalid `pageSize` with HTTP 400 and its message, plus a missing drawing with HTTP 404. |

**What looks generic or inflated.** Plain CRUD blurs into tutorial work. Show the review queue query, valid pagination and actual failures. Do not add EF Core, SQL Server, load claims or customer outcomes to this case study without evidence.
