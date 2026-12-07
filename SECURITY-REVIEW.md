# Security Review

Review date: 2026-12-06

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | HIGH | `src/app/api/setup/route.ts` | 8-30 | The public setup endpoint can allow the first unauthenticated caller to create the `OWNER` account if the deployment has no users yet. | 8/10 |
| 2 | MEDIUM | `next.config.ts`; `src/app/layout.tsx` | 3-13; 20-29 | The repository does not configure baseline response security headers such as CSP, `frame-ancestors`, and HSTS. A hosting provider may add them outside the repository; production responses were not verified. | 9/10 |

## Recommended actions

1. Protect initial owner creation with a high-entropy, one-time bootstrap secret or deployment-level network controls, and disable the setup endpoint after initialization.
2. Configure and verify a suitable Content Security Policy, framing protection, HSTS for HTTPS deployments, and `X-Content-Type-Options` in the application or hosting layer.

## Scope and limitations

- This was a source-code review focused on authentication, authorization, database exposure, secrets, API routes, and common web vulnerabilities. It was not a penetration test.
- No clear SQL injection, unsafe deserialization, hardcoded secret, or XSS sink was identified in the reviewed application code.
- `.env.local` contents were not inspected or disclosed. Database credentials, hosting configuration, and deployed response headers could not be verified.
- Authentication and session protections for mutating APIs may depend on deployment cookie and proxy settings and were not confirmed end to end.
