# Security Policy

## Supported Versions

Security updates are provided for the latest release of Lockout.

| Version | Supported |
| :--- | :---: |
| `1.11.x` (latest) | Yes |
| `< 1.11.0` | No |

## Reporting a Vulnerability

Please do **not** report security vulnerabilities through public GitHub issues, pull requests, or Discord.

Instead, report vulnerabilities privately using GitHub Security Advisories:

- **Private report:** https://github.com/shubGupta10/focus-app/security/advisories/new

When reporting, please include:

- A clear description of the issue and its potential impact.
- Steps to reproduce (device model, Android version, and Lockout version).
- Any relevant logs, screenshots, or proof-of-concept details.

## What to Expect

- Initial acknowledgment within **7 days**.
- A follow-up with triage status, fix plan, or request for more information.
- Credit in the release notes if you would like to be acknowledged once a fix is published.

## Scope

Examples of security concerns relevant to Lockout:

- Unauthorized bypasses of local data protections or backup/restore handling (`focus.db` / SQLite import-export).
- Unintended privilege escalation or unsafe handling of Android permissions, intents, deep links (`lockout://`), foreground services, or overlays.
- Supply-chain, CI/CD workflow, or APK signing integrity issues.
- Unexpected collection or leakage of personal data.
