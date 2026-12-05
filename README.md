# SENTINEL / Marketing Reliability Engine

Catch campaign failures before they cost money. SENTINEL checks every live campaign for a broken landing page, missing UTMs, lost conversion tracking, failed CRM delivery and budget overspend. It ranks what it finds into one incident report, and each incident names its owner and the next action.

An Aether Hive Systems Lab prototype. Every rule is a plain check: no AI guesswork and no live ad spend. Missing evidence counts as **unknown**, never as a pass.

[![CI](https://github.com/darealone/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/darealone/sentinel/actions/workflows/ci.yml)

**Live demo:** https://darealone.github.io/sentinel/

## What's inside

| Path | What it is |
|---|---|
| `index.html` | Browser demo. Inject failures into three fictional campaigns, run the audit, read the incident queue and export it as JSON. It sends no requests. |
| `src/audit.js` | The audit rules and the sample campaigns. The demo and both workflows carry identical copies of these rules. |
| `workflows/sentinel-demo.n8n.json` | n8n offline simulation: fixed failures, no external calls. |
| `workflows/sentinel-live-starter.n8n.json` | n8n live starter: probes approved campaign URLs every 15 minutes and checks HTTP status and UTMs. |
| `test/audit.test.js` | Tests for the rules, the copies of the rules in the demo and workflows, and the workflow wiring. |

## Flow

```mermaid
flowchart LR
  T[Manual / every 15 min] --> U[Approved campaign URLs]
  U --> P[Probe destination]
  P --> M[Map probe results]
  M --> E[Evaluate checks]
  E --> R[Build incident report]
```

## Run the demo

Open `index.html` in a browser, or serve the folder:

```bash
npm start   # python3 -m http.server 8080 → http://localhost:8080
```

You can also deploy the folder as a static site, for example with GitHub Pages.

## Run in n8n

1. **Simulation.** Import `workflows/sentinel-demo.n8n.json` (*Import from File*) and run it manually. Expected result: 15 checks, 12 passed, 2 critical, 1 warning, 0 unknown. The last node outputs a structured report and a readable message. Nothing is sent anywhere.
2. **Live starter.** Import `workflows/sentinel-live-starter.n8n.json`. Replace the sample `example.com` URLs in *Approved campaign URLs* with your approved public campaign URLs. Run it manually before you activate the 15-minute schedule.
   - HTTP requests return the full response, accept non-2xx statuses and time out after 10 s.
   - Conversion, CRM and budget checks stay **unknown** until you connect evidence adapters for them.

## Rules

| Check | Pass | Fails as | Unknown when |
|---|---|---|---|
| Landing page | HTTP 2xx / 3xx | **critical** (other valid code) | no status (network error, timeout) |
| Attribution | `utm_source`, `utm_medium` and `utm_campaign` are all set | **warning** (lists the missing ones) | — |
| Conversion event | synthetic test event observed | **critical** (event absent) | no test result |
| CRM delivery | test record received | **critical** (record missing) | no test result |
| Budget pacing | spend ≤ 120% of the expected spend to date | **warning** | spend or target missing or invalid |

Incidents are ranked critical → warning → unknown.

The rules have limits:
- A successful HTTP response does not prove that the page works.
- The UTM check only confirms the parameters are present. It does not check them against a campaign registry.
- The 120% threshold is a sample policy, not a universal rule.

## Test

```bash
npm test
```

You need Node 18 or newer. There are no dependencies. CI runs the tests on every push and pull request.

## Production backlog

- **Evidence adapters:**
  - advertising APIs for spend and campaign metadata
  - browser tests for conversion and form delivery that respect consent
  - CRM lookups by synthetic correlation ID
  - expected spend from the approved pacing plan
- **Incident handling:**
  - persistent incident state, deduplication and recovery detection
  - retry with backoff
  - alerts to Slack or Teams
  - owner mapping and acknowledgement
- **Operations:**
  - review the monitoring setup whenever a check comes back unknown
  - never pause campaigns automatically

These adapters, the alerts and an n8n runtime import have not been tested yet.

## Security

See [SECURITY.md](SECURITY.md). In short:
- Restrict probes to approved public domains and enforce egress rules against SSRF.
- The n8n HTTP node may follow redirects, so check redirect chains separately if that matters.
- Use least-privilege credentials and keep personal data out of logs.
- Never send synthetic leads into real sales queues.

Reference: [n8n HTTP Request node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/)

## License

[MIT](LICENSE) © 2026 Al Hashemi
