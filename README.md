# Starr Health Claims Copilot
Open index.html directly in a browser. No login, environment variables, dependencies or network access required. Run `node --test rules.test.js` with Node 22+.

This local prototype estimates co-pay and applies the 2027 room exemption using officer-entered deductions. Hospitals and cases are fictional. No data is saved. Do not use for actual decisions.

## Evaluation
On seven synthetic cases scored by exact claim type and payout, forcing the legacy branch scored 2/7 and date-based selection scored 7/7. Five new scenarios cover both day-care triggers, non-network, combined changes and the Senior cap. Two pre-cutoff cases passed both runs. Two additional validation tests passed. These results measure the supplied change request only.

## Pending
Full brief and claims pack needed to verify baseline policies, integration names and test hook schema. Document processing, eligibility, clause reasoning, fraud checks, authentication, durable audit, SOAP and deployment remain open.

## AI usage
Codex drafted the interface, rule logic, synthetic tests and documentation from the pasted overview and M7 request.
