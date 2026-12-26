# Starr Health Claims Copilot

[Open the claims desk](https://acciovenkateswar.vercel.app/) · [Architecture](ARCHITECTURE.md) · [Change history](CHANGELOG.md)

A review workspace for synthetic health claims. It calculates a recommendation and never issues a payment. No test login is required for the public demo.

## Try it without the pack
Select **Try sample OCR** to generate three synthetic images in memory. The real OCR worker reads a bill, discharge summary and member card. Check the source text per document. Expected arithmetic is ₹23,500 less ₹500 for gloves and ₹2,500 for room and nursing adjustments, leaving ₹20,500. OCR varies by device.

Expand **2027 impact** to compare the same inputs under both versions. A legacy estimate with unresolved eligibility is marked for review. The comparison cannot override the active decision. **Print assessment** opens the browser print dialog. Use **Reset sample** to undo sample edits while retaining review history.

## Two-minute walkthrough
1. Select **Cataract surgery**. The 2027 day-care exemption leaves ₹52,000 after non-payables. Clause 4.3 caps this at ₹40,000. Smart and out-of-network co-pay reduce payment to ₹30,000.
2. Select **Senior stay**. With ₹50,000 eligible the combined 35% is capped at 30%, leaving ₹35,000. Change the hospital to Lakeview to remove the network charge.
3. Select **Invoice mismatch**. Check the conflicting totals, choose Query, enter a note and record a review. Expand history to export JSON.
4. Choose **Open claims pack** and select the extracted folder with claims_index.json. The first claim scans automatically. Select another and click Extract documents to enqueue it. Alternatively choose **New claim** with PDFs and photos for one claim. Compare OCR to the source, correct fields and verify the policy start before recording. An unknown network must be resolved for 2027 claims.

## Run
Use Node 22+ and a current desktop Chromium browser. No environment variables are required for local OCR or rule evaluation.

```sh
npm ci
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8080. Static hosting supports the workbench. Vercel serves the additional Node handlers under api/. Use Vercel dev for local API testing. Keep credentials server-side and out of git.

## API
POST /api/assess with synthetic JSON. Returns decision, payable_amount in whole INR, policy_clauses, reason and claim_type. Invalid inputs return 422. The route and body are provisional pending confirmation of the contest test contract.

```sh
curl https://acciovenkateswar.vercel.app/api/assess -H 'Content-Type: application/json' -d '{
 "plan":"Senior","age":69,"sum_insured":500000,"first_policy_start_date":"2022-01-01",
 "admission_date":"2027-01-01","discharge_date":"2027-01-03","network":false,
 "room_days":2,"total_billed":50000,"line_items":[{"name":"Pharmacy","amount":50000}]}'
```

Optional fields include diagnosis, discharge_summary, eyes (0, 1, 2), icu, accident, balance, exclusion, duplicate and mismatch. An estimate on query is held for review. Without a first policy date the amount is provisional and the UI permits only a query.

## Status and boundaries
- Browser OCR uses local PDF.js and an English Tesseract worker. English templates and whole-rupee bills work best. OCR can miss rows or digits. Verify dates, room days, procedure, balance and exclusions manually. Hospital mappings are synthetic. A single room rate is assumed throughout the stay.
- Deterministic estimates cover 1.3, 3.1–3.2, 4.1–4.3, 5.1–5.2, 6.1 and M7. Admission is used as the illness date proxy. Verify exact stay hours manually. Same-day legacy stays require review. Checks under 7.4 include competing invoices, date conflicts, policy mismatches and arithmetic errors. Identical scans count once.
- Clause explanations use rule citations. An optional browser LanguageModel can draft commentary from those citations if already installed. Unavailable models or unsupported citation IDs fall back to rule evidence. No model can set payment. No live model was verified during development.
- POST /api/member is disabled by default. Set the server variables in .env.example only after validating the insurer WSDL, session fields and India residency. The read-only adapter expects username/password and a mapped member with plan, age, sum_insured and first_policy_start_date. Session refresh was tested with a stub. Live SOAP, official tool names and test hook compatibility are unverified.
- Files stay in memory. Local review records persist in browser storage and can be edited or cleared by that user. No central authentication or tamper-resistant log. The optional lookup sends a policy number only on request. Functions target Mumbai. Infrastructure residency is not certified. Use synthetic data only.

## Evaluation
Seven synthetic scenarios are run with forced legacy logic and again using admission-date routing. Exact type plus payout improved from **2/7 to 7/7**. The two pre-cutoff cases stayed unchanged.

| New scenario | Legacy payout | Dated payout |
|---|---:|---:|
| Same-day | 45,000 | 50,000 |
| Day-care text | 46,000 | 50,000 |
| Non-network | 50,000 | 42,500 |
| Day care and non-network, Smart 61 | 40,500 | 37,500 |
| Senior non-network | 40,000 | 35,000 |

Local Apple Vision development run on the supplied v1 pack processed 286 files across 60 claims. On 20 labelled cases, exact decision and payout together improved from **11/20 to 20/20** after OCR punctuation fixes, per-line rounding, duplicate handling and an inferred label convention. These are same-set development results. There is no held-out accuracy estimate. The pack describes approval as full payment, but several labels allow small deductions. We provisionally label at least 98% payable as approve. This threshold never changes the payout. Missing SOAP history means this benchmark skips waiting periods. Browser OCR is different. One browser smoke test on CLM001 yielded ₹51,300.

To reproduce on macOS with Xcode command line tools, put the extracted pack outside the repo. The offline helper reads page one of each PDF for this pack. The browser processes all pages.

```sh
PACK=/absolute/path/to/pack
mkdir -p work/text
clang -framework Vision -framework Foundation -framework PDFKit -framework AppKit ocr.m -o work/ocr
work/ocr "$PACK"/claims/CLM*/*
node evaluate.js "$PACK" work/text
```

The evaluator predicts from documents before loading gold labels. Keep local extracts and review exports private.

## AI usage log
Dec 25–26, 2026 · OpenAI Codex assisted with the initial prototype, policy interpretation, OCR pipeline, UI, integrations, tests, debugging, documentation and deployment checks. Apple Vision processed the local evaluation scans. Tesseract runs in the workbench. Rule calculations use no generative model.
