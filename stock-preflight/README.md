# Stock Preflight

[Watch the 30-second working demo](public/Stock-Preflight-Working-Demo.mp4) · [Shop count CSV](public/samples/shop-count.csv) · [Supplier CSV](public/samples/supplier-sheet.csv)


## The problem

A small shop gets product data from POS exports, supplier sheets, and physical counts. If two files list the same SKU with different quantities, combining the sheets can publish the wrong availability. A blank price or a negative count can also make a bulk import fail or introduce bad data.

The workflow was inspired by public Freelancer requests for [inventory CSV cleanup](https://www.freelancer.com/projects/content-creation/Organize-Product-Inventory-Spreadsheet) and [inventory discrepancy tracking](https://www.freelancer.com/projects/google-sheets/google-sheets-inventory-data-entry). The sample and all shop details are fictional.

## What the demo does

| Problem | Technical decision |
| --- | --- |
| The same SKU appears as `IKAT-01` and `ikat-01`, with counts of 18 and 81. | Normalize SKU case and whitespace for matching. Show both source rows. Keep an explicit selection and record the exclusion. |
| Suppliers use headings such as Qty, On Hand and Item Code. | Match aliases to a canonical schema. Reject missing or ambiguous columns before replacing the current review. |
| Stock is negative or a price is missing. | Validate each field. Hold both export buttons until all blocking issues are resolved. |
| Someone needs to explain what changed. | Export a separate change log with file, source line, original value, replacement and decision. |
| A quoted CSV field contains commas or line breaks. | Parse CSV quoting and carry physical source line numbers through the review. Protect formula-like text for spreadsheet export. |

## Run it

Open the supplied portable HTML in a browser, or run `python3 -m http.server 8080` from this folder with `--directory public` and open http://localhost:8080. Start with the included sample. Keep 18 for IKAT-01, change TOTE-04 stock to 6, and set SCARF-02 to ₹549. The result is four products and three logged decisions.

You can import up to 10 comma-separated UTF-8 CSV files with at most 2,500 total products per review. Required fields are SKU, product name, stock, and price. The normalized export is a generic four-column CSV in INR. If an online platform expects its own import schema, map these columns to that template before using the CSV. The app works entirely in the browser and keeps the current review in memory.

- `node --test tests/inventory.test.cjs` runs the reconciliation tests.
- `node build.mjs` builds the portable HTML file.
- The source code is MIT licensed. The original illustration is included as the demo artwork.

## Art direction

The indigo and ivory palette and carved-repeat rhythm draw on The Met’s [Fragment of a Floorspread](https://www.metmuseum.org/art/collection/search/453184) and its [Gujarat Sultanate textile fragment](https://www.metmuseum.org/art/collection/search/452912). The repeat patterns, figures and shop scene were created for this demo.

## Vercel

Import the repository with the Stock Preflight folder as the project root. The included Vercel configuration serves `public/` directly. There is no build dependency or server runtime. Opening the live page loads the synthetic sample by default. The demo video, English captions and sample CSVs are linked from the live page.
