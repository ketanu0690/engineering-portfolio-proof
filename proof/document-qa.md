# Engineering Document Q&A with Citations

## Profile case study

I built document Q&A that linked answers to the passages they came from. I wrote the retrieval-to-citation flow, built the tokenizer that splits words into tokens, and worked on background jobs. We used OpenSearch to find the relevant passages. The system processed one 1 GB file, and I reported roughly 1,000 files. The exact file-count scope, user adoption and citation accuracy are **MISSING**. My next improvement would let someone click a citation and jump to the highlighted source text. Confirmed stack includes RAG and OpenSearch.

## GitHub or portfolio case study

The project let someone ask a question about documents and see where the answer came from. Source visibility was part of the result. The interface showed a diagram linking the answer to relevant document passages. Who actually used the original and what questions they asked are **MISSING**.

I built the flow that retrieved the relevant parts of the documents and attached source references to the result. We used OpenSearch for passage retrieval. I also built a tokenizer that splits words into tokens and worked on the background jobs. The source discussion did not establish what ingestion format or libraries were used, how jobs retried, how passages were ranked, or the exact retrieval decision that improved results. Those details are **MISSING**. I would explain the walkthrough from a retrieved passage to a visible citation in a client call, then bring a concrete ranking or ingestion example when I can describe it accurately.

The system processed a single 1 GB file. Roughly 1,000 files were reported, but the conversation did not establish whether that number describes a tested batch, the whole corpus or another count. Citation accuracy, response latency and the original public repo are **MISSING**. The 1 GB result describes observed processing in the original implementation.

The public demo uses synthetic engineering passages and a local extractive search. Ask about a cable tray and click the citation to open the highlighted passage. Ask an unrelated question and it says there is no supporting source. This illustrates the interaction I would add to the original. It also gives me a precise next evaluation target: check whether each answer cites the expected section and whether the system abstains on questions outside the corpus. No measured evaluation result is available yet.

## README structure

- **Title and pitch** — Engineering Document Q&A with Citations. Ask a question and inspect the engineering passage behind the answer.
- **Live demo** — [https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app](https://engineering-portfolio-proof-ketanu0690s-projects.vercel.app).
- **Screenshots and GIF** — `[Question and answer]`, `[Highlighted citation]`, `[No supporting passage]`.
- **Architecture diagram** — Demo question → token matching → ranked sample passages → result and citation → React source pane. Label original OpenSearch retrieval separately.
- **Features and tech** — Extractive answers, citation opening, abstention, React, Node and a small local passage index.
- **Run** — `npm ci`, `npm run dev`, choose Document Q&A.
- **What I learned** — I had to carry the identity of the retrieved passage into what the reader sees.
- **Roadmap** — A labeled set of engineering questions and expected section IDs. Track source correctness and abstention. Add upload processing only after documenting the job and file-limit behavior.

## Demo video script · 65–80 seconds

| Time | Screen | Say |
| --- | --- | --- |
| 0–5s | Ask a drawing specification, question ready | “If a tool tells you the required cable clearance, can you check where it got the number?” |
| 5–22s | Ask “How much clearance is required above the cable tray?” | “I built document Q&A where answers link back to their sources. The original used OpenSearch for passage retrieval. Here I’m using a small, synthetic drawing review specification to show the interaction.” |
| 22–42s | Show the 150 mm answer, then click the citation | “The answer points to section two on page three. When I open it, the source pane highlights the exact passage, including the drawing reference. That gives the reader something they can verify before acting on it.” |
| 42–61s | Ask “Which router uses BGP?” | “I can also ask something outside these documents. The tool reports that it found no supporting passage. That behavior is worth testing alongside citation accuracy.” |
| 61–76s | Return to the highlighted passage | “If you have documents people keep searching manually, send me a few sample questions and the sources you expect to answer them. We can scope a small pilot.” |

## Exact screenshots to capture

| Screen | Must be visible |
| --- | --- |
| Cable clearance result | Full question, 150 mm answer, section 2 and page 3 citation, and sample-data label. |
| Citation opened | Document name, section, page number and highlighted text including E-104. |
| Unsupported question | An unrelated question and the no-supporting-passage response. |

**What looks generic or inflated.** A chatbot screenshot proves very little. Show the cited paragraph and an unsupported question. Be ready to explain what “processed a 1 GB file” means before turning it into a supported upload limit. Keep the original and demo stacks clear.
