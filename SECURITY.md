# Security

Report vulnerabilities privately to the maintainers (add a security contact address here before launch).
Do not open public issues for security problems.

Controls in place at this stage: server-side RBAC, validated environment config, security headers,
CodeQL, dependency review, `npm audit`, secret scanning, Dependabot. Planned: MFA for privileged
accounts, rate limiting, signed webhook verification, audit logging.

## Controls in place (Phase 6a)

- Content-Security-Policy and other security headers (script policy still allows inline scripts; nonce-based CSP is planned).
- Regression test (`src/security.guards.test.ts`) that fails if a server action or API route stops authenticating.
- Legal text is rendered from parsed data, never as raw HTML.
- Private files and exports are served only after an owner or reviewer check, with `no-store` caching.
- Personal data exports are audit-logged and select fields explicitly (no password hashes).

## Still to do (Phase 6b and later)

Multi-factor authentication for staff accounts, shared-store rate limiting, password reset, nonce-based CSP,
malware scanning of uploads, an external penetration test before launch.
