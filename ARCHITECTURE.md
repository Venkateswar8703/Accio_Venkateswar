# System design

```mermaid
flowchart LR
  Files[Local folder or files] --> Queue[Browser FIFO]
  Queue --> PDF[PDF.js and Tesseract worker]
  PDF --> Parse[Template extraction]
  Parse --> Desk[Officer edits]
  Desk --> Rules[Versioned assessment]
  JSON[POST /api/assess] --> Rules
  Rules --> Review[Decision and conflict checks]
  Review --> Log[Local history and JSON export]
  Review -. cited evidence .-> AI[Optional device model]
  Desk -. optional member lookup .-> Adapter[Protected Node SOAP client]
  Adapter -. configured WSDL .-> Core[Insurer sandbox]
```

## Model and trust
A queue entry carries ID, policy reference, files, page text, draft and status. The draft includes coverage, ISO calendar dates, hospital/network, procedure, stay and itemised whole-INR charges. The item sum drives the estimate when the invoice conflicts. Conflicts hold the estimate for review. Clause 4.2 rounds each adjusted fee before summing. Exclusions precede cataract and available-cover limits. Co-pay is last. A review event stores timestamp, ID, numeric and categorical inputs, bill lines, result, officer choice and note. It omits source scans, summary, diagnosis and hospital. Notes and lines can still contain personal data.

## Rollout and trade-offs
Admission date selects the rules, independently of import time. The legacy switch is available to the test runner and never supplied by the public handler. Historical reviews retain the version and result. Re-run the legacy and 2027 fixtures before changes. Roll back via the previous deployment if a regression occurs.

One worker serialises scans to bound memory. Tabs are independent and closing a tab drops its queue. Local processing limits transfers but depends on the device. The protected lookup retries one expired session, uses a ten-second request timeout and never writes to the insurer. Rule outputs remain independent of generated commentary. The shared officer key is a sandbox control only.

For production, validate the core schema, add role-based authentication, move jobs to an India-hosted durable queue with per-claim idempotency, sign append-only review events, enforce retention and load-test throughput. Verify hosting, logs and backups before accepting personal records.
