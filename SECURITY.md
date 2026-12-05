# Security

This project ships no credentials, makes no requests from the browser demo and sends nothing out of n8n.

When you run the live starter:
- Probe only approved public campaign domains. Enforce egress rules in n8n so the HTTP node cannot reach internal addresses (SSRF).
- Use least-privilege n8n credentials if you add adapters. Keep personal data out of execution logs and set a retention period.
- Never send synthetic test leads into a real sales queue without isolation.

Report a problem through a private GitHub security advisory on this repository rather than a public issue.
