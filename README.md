# BLUE PULSE

Independent VoteEye-inspired visual redesign workspace for TechPulse Africa.

## Purpose
This public repository contains the isolated BLUE PULSE frontend preview and its static UI assets so an independent designer or AI can inspect and redesign it.

## Separation and safety
- BLUE PULSE is an experimental, independent redesign workspace.
- The canonical TechPulse Africa / PULSE PRIME project remains in the original private repository.
- This repository is a frontend-only snapshot. It intentionally excludes the original admin area, backend/API worker source, database migrations, operational/security documentation, deployment workflows, Cloudflare configuration, and secrets.
- Do not connect this repository to the primary site's production deployment or replace the PULSE PRIME baseline.
- Any future deployment must use a separately approved preview environment and separately configured credentials.

## Starting point
Open `redesign-preview.html` to inspect the VoteEye-inspired blue preview. The original homepage snapshot is retained as `index.html`.

## Working agreement
Keep redesign work in this repository. Do not copy changes back to PULSE PRIME unless the owner explicitly approves a migration after comparison and testing.


## Snapshot provenance

The starting frontend snapshot was taken from the private source branch `redesign/voteeye-blue-preview` at source commit `42e8f936e56b93e10ae390e73478ae07cedf47f7` on 26 December 2026. Only the public-facing HTML, CSS, JavaScript, and selected static design assets required for the redesign preview were copied.

This is a sanitized frontend snapshot, not a full repository/history migration. The original private repository and branch remain unchanged. Admin pages, API/worker source, migrations, tests, deployment workflows, Cloudflare account/service configuration, and internal operational/security documents were deliberately excluded.
