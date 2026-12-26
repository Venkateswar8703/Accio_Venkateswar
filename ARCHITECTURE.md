# Local prototype
Sample → editable browser form → decide(claim) → payout breakdown

Claim fields are ISO calendar dates, age, plan, summary, network boolean and whole rupee amounts. The hospital lookup supplies the initial network status. The pure function selects a version by admission date on every calculation, so a December admission processed in January keeps legacy treatment. The optional legacy override is for evaluation only.

Browser-only execution keeps sample data local but provides no trusted enforcement or history. Before integrating a queue, run the rules server-side, persist the original inputs, version and calculation for each review, and replay historical cases against verified policy fixtures.
