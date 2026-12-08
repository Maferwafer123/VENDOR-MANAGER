# Vendor Manager

One place to manage the vendors a company depends on: their records, questions and incidents, meetings, onboarding and renewals.

This is a personal project and an interactive mockup. **All companies, people and amounts are fictional.**

**Live demo:** https://vendormanager.vercel.app

## What you can try

- **Ask:** get an answer with its evidence, or escalate it as a ticket.
- **Tickets:** point-by-point follow-up, approvals before anything reaches the vendor, and ratings.
- **Vendor records:** contacts and escalation path, products, documents.
- **Calendar and meetings:** renewals, key rotations, suggested agenda.
- **Onboarding, renewal summary and feedback survey.**

Switch between requester and vendor manager with **Log in as manager** (demo only, no password).

## Limits

No real login, database, email or AI yet. Changes are saved only in your browser.

## Run it

Plain HTML, CSS and JavaScript, no dependencies.

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173. Tests: `npm test`.
