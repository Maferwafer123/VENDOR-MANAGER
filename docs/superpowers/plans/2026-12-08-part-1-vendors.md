# Part 1: Vendors Implementation Plan

> **For agentic workers:** executed inline (superpowers:executing-plans).

**Goal:** vendor records that the vendor manager can create, edit, archive and document, with role views.

**Architecture:** same static app. `js/store.js` keeps vendors, tickets and role in `localStorage`; rules stay pure in `js/logic.js`; screens in `js/views/`.

**Spec:** `docs/superpowers/specs/2026-12-08-vendor-manager-design.md` (sections 4, 5, 14)

## Global Constraints
- Fictional data only; UI in English; no dependencies; login is simulated and has no password field.
- Document categories: Contracts, NDA, Security and compliance, Technical integration, Reports and guides, Other.
- Only the vendor manager creates, edits, archives or changes documents. Everyone sees them.
- Pending tickets are never hidden, including those of archived vendors.

## Review Focus
- A link such as `javascript:` is never rendered as a link (test `safeUrl`).
- Editing a vendor keeps its ticket prefix, documents and archived flag (test `saveVendor`).
- Corrupt or unavailable browser storage falls back to the sample data.
- Archived vendors cannot receive new tickets or meetings and leave "Coming up".
- Ask answers follow the edited fee and renewal values.

## Tasks
1. Rules and storage. `saveVendor(fields, vendors, existing) -> {errors, vendor}`, `recipients(vendor, urgency) -> contact[]`, `safeUrl(text) -> string`. Contact `{name,title,email,phone,level,urgencies[],meetings}`; document `{name,category,direction,link}`. Tests first.
2. Role: `View as` in the sidebar, demo login dialog, reset demo data.
3. Vendors: add and edit form with repeatable contacts (order = escalation order) and products; archive, restore, "Show archived" (greyed).
4. Documents tab grouped and filtered by category.
5. Rounded navigation and logo motif.
6. Browser check (desktop and 375px), commit.
