# Changelog

## 1.0.0 — 2026-12-05
- Browser demo: pick failures, run the audit, read ranked incidents, export JSON. No external requests.
- Audit rules in `src/audit.js`; the demo and both n8n workflows carry identical copies, checked by the tests; CI on GitHub Actions.
- n8n workflows: offline simulation, and a live HTTP + UTM starter on a 15-minute schedule.
- Tests for the rules, the n8n copies of the rules and the workflow wiring.
