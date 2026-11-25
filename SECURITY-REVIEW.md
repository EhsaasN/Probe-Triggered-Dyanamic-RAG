# Security Review

**Project:** Probe Triggered Dynamic RAG
**Date:** 2026-11-25
**Scope:** Next.js frontend, Supabase integration, chat database migration, and FastAPI/ngrok boundary
**Review mode:** Read-only source review; no files, databases, migrations, or configuration were changed during the audit. This report omits all credential values.

## Overall assessment

No Critical or High findings were evidenced by the source review. The highest priorities are potential credential exposure in a tracked environment template and an unauthenticated FastAPI generation endpoint that may be reachable through ngrok. Reachability, credential validity, and deployed database policy state were not verified.

## Findings

### 1. Credential-shaped values in a tracked environment template

- **Severity:** Medium
- **Confidence:** 9/10
- **Location:** `model/.env.example:1-2,4`
- **Status:** The tracked file contains credential-shaped values; whether they are valid or privileged credentials was not tested.
- **Exploit and impact:** Anyone with repository access could copy and use valid values. Depending on their scope, this could permit unauthorized provider usage, resource consumption, or tunnel access.
- **Recommendation:** Treat the values as exposed until proven to be placeholders. Rotate them if real, replace them with placeholders, review provider usage, and consider repository-history exposure.

### 2. Unauthenticated FastAPI generation endpoint

- **Severity:** Medium
- **Confidence:** 8/10
- **Location:** `model/main.py:178-184,204`
- **Status:** The route has no application-level authentication and startup creates an ngrok tunnel. Whether the tunnel was publicly reachable at audit time was not tested.
- **Exploit and impact:** A caller who can reach the endpoint can invoke generation without authenticating through the frontend. This may bypass account-level controls and consume model or retrieval resources.
- **Recommendation:** Authenticate requests at FastAPI independently of the Next.js proxy, restrict ingress where possible, and add rate limiting.

### 3. Generation inputs lack explicit server-side bounds

- **Severity:** Medium
- **Confidence:** 8/10
- **Location:** `model/main.py:51-56`
- **Status:** Request fields do not define explicit upper/lower bounds in the reviewed schema.
- **Exploit and impact:** If the endpoint is reachable, a direct caller can submit excessive prompt or generation values, potentially causing high compute use, long requests, or resource exhaustion.
- **Recommendation:** Apply Pydantic field constraints, enforce request-body size limits, and validate settings again in FastAPI rather than relying on frontend validation.

### 4. Prompt logging and raw exception disclosure

- **Severity:** Low
- **Confidence:** 8/10
- **Location:** `model/main.py:75,100,184`
- **Status:** Prompt/retrieval data is printed, and exception text is returned to the caller. The accessibility of logs and sensitivity of specific exception contents were not tested.
- **Exploit and impact:** Anyone with access to retained logs may see user content; callers may receive internal implementation details in error responses.
- **Recommendation:** Redact or omit prompt content from logs and return generic client errors while retaining safe server-side diagnostics.

## Controls observed

- Supabase SSR is used for authentication. Chat pages and API operations check the authenticated user, and chat operations scope data access to that user.
- The chat migration includes RLS, ownership constraints for messages, and a relationship ensuring messages belong to the same conversation and user. This does not establish that the migration is applied or correctly configured in the live project.
- The frontend uses a Supabase publishable key rather than a service-role key. FastAPI configuration is routed through server-side frontend code.
- Reviewed chat content is rendered as React text; no evident raw-HTML rendering sink was identified.
- Login/signup validate basic credential shape, and callback redirects use the configured application origin.

## Missing controls and verification limits

- No rate limiting was found for auth or generation flows.
- No custom Content Security Policy or other security headers were found in the reviewed Next.js configuration.
- Python dependencies are not pinned in the reviewed requirements file; no dependency advisory scan was performed.
- Live credential validity, current ngrok exposure, deployed cookie flags, actual Supabase RLS state, cross-user access behavior, and live FastAPI responses were not tested.

## Prioritized remediation

1. Rotate any real credentials in the tracked environment template; replace values with placeholders and review provider activity and repository history.
2. Add independent FastAPI authentication and restrict access to `/generate`; add rate limiting.
3. Bound request size and all generation parameters in the backend schema.
4. Remove sensitive prompt logging and avoid returning raw exception details.
5. Verify live Supabase RLS and cookie settings; add security headers and pin/scan backend dependencies.
