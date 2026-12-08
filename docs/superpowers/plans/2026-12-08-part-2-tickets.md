# Part 2: Tickets Implementation Plan

> **For agentic workers:** executed inline.

**Spec:** `docs/superpowers/specs/2026-12-08-vendor-manager-design.md` (section 8, section 14 part 2)

**Goal:** a ticket can go through its whole life in the demo.

**Architecture:** pure transitions in `js/workflow.js` (return an error text or ''), drawer UI in `js/views/ticket-drawer.js`.

## Global Constraints
- Internal notes never go to the vendor. Only the vendor manager sends or approves replies.
- Points are marked only by the requester of the ticket or the vendor manager.
- An automatic receipt does not move the ticket.
- Closing needs the requester; the manager may close with a reason while it waits on the requester.
- Rating is 1 to 5 with optional comment; shared with the vendor without names.
- Follow-up default: every 2 days; every 2 hours to the vendor on critical tickets.
- No email is sent; the vendor reply is simulated.

## Review Focus
- Another requester cannot mark, reply, close or rate.
- Tickets saved before this change (no messages) still open.
- A new question from the requester becomes new numbered points only after approval.
- "Send to requester" is blocked while a reply waits for approval.

## Not in this part
SLA compliance levels (part 5), merging duplicate outage reports.
