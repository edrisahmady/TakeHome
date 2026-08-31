# Submission

Fill in every section and commit this file to your repo. Reviewers work from this document first, so treat it as part of the deliverable.

## 1. Links

Deployed URL, repo, and demo video.

- **Deployed app**:https://take-home-nine-kappa.vercel.app/
- **Repo**:https://github.com/edrisahmady/TakeHome.git
- **Video**:https://drive.google.com/file/d/1f1RGG_TPukCYiwZQJIjdb-0AJVeRxL1P/view?usp=sharing

## 2. Test credentials

One row per role. "What to try" should tell a reviewer what to click to see this role's experience.

**Acme Corp**

| Role       | Email                            | Password            | What to try while logged in as this user                                                                                                                                                                                                                                                                                                          |
| ---------- | -------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin      | edrisahmady97+tomhanks@gmail.com | tomhanks@password   | Navigate to the Teams page and verify full user management as an Admin, including inviting users, changing existing user roles, removing users, and testing multi-factor authentication (MFA)                                                                                                                                                     |
| Team-lead  | edrisahmady97+depp@gmail.com     | johnnydepp@password | Navigate to the Teams page and verify that users can add members with the same role or lower-privileged roles, such as Compliance. Confirm that attempting to add an Admin returns the expected error. Verify the ability to invite users with Team Lead and Compliance roles, revoke pending invitations, and confirm login is gated behind MFA. |
| Complience | edrisahmady97+drake@gmail.com    | drake@password      | Test MFA login using the Compliance role, which has the lowest level of privilege. Verify that the user can view the users table but cannot perform any user management actions.                                                                                                                                                                  |
| SSO User   | ssouser@acme.com                 | N/A                 | Verify the same functionality as the Admin flow, but log in through SSO using the Test Provider. You can also sign in with any acme.com email address to test the Compliance role and confirm its restricted permissions.                                                                                                                         |

**Secret Corp**

| Role  | Email                          | Password         | What to try while logged in as this user                                                                                                                                                                                                      |
| ----- | ------------------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin | edrisahmady97+secret@gmail.com | secret1@password | Upon login, you should not be prompted for MFA. Once logged in, navigate to the Teams page and confirm that only two users are visible. This verifies that you are in a separate organization and demonstrates proper multi-tenant isolation. |
|       |                                |                  |                                                                                                                                                                                                                                               |

## 3. Requirement map

One row per requirement as you understood them from the brief. Your enumeration is part of the answer.

| Scenario requirement                                                             | Where it's addressed (route / file / dashboard surface)                                                                                                                                                                                                                                                                                                                  | Notes on your interpretation                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Each customer is an isolated workspace. zero visibility into others              | Dashboard: **Organizations** https://dashboard.workos.com/environment_01M17AV1RMNWKYE7WXGZE9QWB8/organizations. Code: `src/app/team/page.tsx` scopes every member query to the verified `organizationId` from `withAuth()` (`listOrganizationMemberships({ organizationId })` and the widget token's `organizationId`). AuthKit carries `organizationId` in the session. | each customer = one WorkOS organization                                                                                                                                                              |
| Admins self-serve invite / remove / change access, in-app                        | Code: `src/app/team/page.tsx` + `src/app/team/users-management-widget.tsx` render the WorkOS **User Management widget** for users with `widgets:users-table:manage`. Dashboard: **Authorization → Permissions**.                                                                                                                                                         | Used the drop-in widget for admins; no custom management UI or support tickets to change within the dashboard                                                                                        |
| Three roles — admin (run), team lead (manage own people), compliance (read-only) | Dashboard: **Authorization → Roles** (Admin, Team-Lead, Compliance) + **Permissions** (`members:read`, `members:invite`, `members:manage-admins`, `widgets:users-table:manage`); Compliance = org default. Code: `src/app/team/page.tsx` permission checks — widget vs. read-only table vs. no access; `src/app/account/page.tsx` shows role/permissions.                | Access is permission-driven, not name-driven. Admin is a permission _superset_ (`members:manage-admins`) so it can manage all; Team-Lead manages Team-Lead+Compliance only; Compliance is read-only. |
| SSO through the customer's Okta (dealbreaker)                                    | Dashboard: Acme **SSO connection** via **Test Identity Provider** (Active) + **Organization policy → SSO required for domain members**. Code: handled by AuthKit via `src/app/login/route.ts` and `src/app/callback/route.ts` (no custom SSO code).                                                                                                                      | Test IdP stands in for Okta; AuthKit auto-routes `@acme.com` sign-ins to the IdP. Swapping in real Okta is a dashboard change.                                                                       |
| Admins must use MFA (per customer)                                               | Dashboard: **Acme Organization policy → Multi-Factor Authentication: Required** (+ MFA enabled at environment level).                                                                                                                                                                                                                                                    | MFA is org-wide (admins included); doesn't apply to SSO users (their IdP enforces it). Applied to Acme only.                                                                                         |
| Sessions expire 24h after sign-in (per customer, without affecting others)       | Code: `src/middleware.ts` (per-org absolute timeout keyed on `session.organizationId === ACME_ORG_ID`), `src/app/callback/route.ts` (sets `session_started_at` cookie), `src/app/api/session-expired/route.ts` (`signOut()` + clears cookie), `src/app/page.tsx` (`?expired=1` notice). Env: `ACME_ORG_ID`, `ACME_SESSION_MAX_MINUTES`.                                  | WorkOS session length is env-wide, so per-org cap is enforced in app code, keyed on the org. Other orgs keep the 365-day default.                                                                    |
|                                                                                  |                                                                                                                                                                                                                                                                                                                                                                          |                                                                                                                                                                                                      |

## 4. Decision log

How you worked with AI on this engagement. Be specific: name files, prompts, and moments.

- **Tools used**: Claude, Claude Code
- **Two or three things the AI produced that you kept, and why**:
  - Claude was strong at understanding the project requirements and at working _with_ the WorkOS agent-skill files (`.agents/skills/…`) that `npx skills add workos/skills` downloaded. Rather than have it write WorkOS code from memory, I had it read those skill references first, then use them to generate a single, precise build prompt. That prompt one-shot the creation of the Team page — wiring up the User Management widget to display the org's users and building in the required role-aware functionality (admin widget, team-lead management of lower tiers, compliance read-only). The full prompts are included at the bottom of this document.
  - I had Claude read the WorkOS skill files and the session-management best-practices guide, then generate a single prompt that produced a clean implementation: middleware keyed on the _verified_ `organizationId` (not a spoofable cookie), a hardened timestamp-only login cookie, and a `/api/session-expired` route that runs AuthKit's `signOut()` server-side with a graceful expiry redirect. Other orgs keep the default. I reviewed the output — confirming the org check reads from the verified session and expiry does a real sign-out.
- **Two or three things you rejected or reworked, and why**:
  - I rejected its debugging hypotheses for the widget permissions issue (role priority, then stale sessions), testing and ruling out both before finding the real cause myself: an admin must be a permission superset of any role it manages.
  - I rejected the AI's first suggestion to give Team-Lead full admin-level widget access "and just document it," because it broke least privilege — we reworked it into a real middle tier that manages only Team-Lead and Compliance.
- **The prompt or technique that paid off most**:
  - Providing AI with as much context as possible, without taking its output as gospel. The approach that worked best was solutioning → building → testing, with AI accelerating each step of the process.
- **The worst thing the AI gave you**:
  - While building the User Management widget, Team-Leads couldn't view the users table. Claude repeatedly insisted the problem was with the widget itself and sent me down that path. The actual cause was permissions — the Team-Lead role was missing the permission required to render the widget. Once I added the correct permission to the role, the table loaded. The lesson: the AI anchored on the wrong layer, and I had to step back and check the role configuration myself to find it.

## 5. Pushback

Anything in the brief you'd push back on as the SE, and what you'd propose instead.

- The one thing in the brief I'd push back on is the engineers' idea to call the WorkOS API directly from the frontend with the API key. That exposes a secret key that anyone can extract from browser code, granting full account access. Instead, keep the key server-side and have the client use short-lived, scoped tokens (as this demo does).

## 6. Cut list

What you'd do next with more time, roughly in order.

- Implement a Slack integration for new user sign-ups.
- Improve error handling when Team Lead users are unable to invite certain users.
- Implement group-based permissions.
- connect to real SSO provider

## 7. AI Prompts that assisted me most (refined manually)

Initial prompt to build widget

```
I'm building a role-aware team management page in this Next.js App Router app that uses @workos-inc/authkit-nextjs. Please read the WorkOS skill guides in the .agents and .claude folders before writing code, and follow the current WorkOS SDK APIs.

Context about my setup:
- withAuth() already returns { user, role, permissions, organizationId }. `permissions` is an array of permission slugs.
- The permission slugs I use are:
  - "widgets:users-table:manage"  (admins — full management)
  - "members:read"                (view members, read-only)
  - "members:invite"              (invite new members)
- Packages already installed: @workos-inc/widgets, @tanstack/react-query, @radix-ui/themes, @workos-inc/node, @workos-inc/authkit-nextjs.
- Env vars available: WORKOS_API_KEY, WORKOS_CLIENT_ID.

Build a new page at /team that is role-aware based on the signed-in user's permissions:

1. If the user has "widgets:users-table:manage":
   - Render the WorkOS User Management Widget (<UsersManagement /> from @workos-inc/widgets).
   - Generate the widget auth token SERVER-SIDE using the @workos-inc/node SDK (workos.widgets.getToken with the userId, organizationId, and scope "widgets:users-table:manage"), then pass the token into a client component that renders the widget wrapped in <WorkOsWidgets>. Import the required widgets CSS.

2. Else if the user has "members:read":
   - Show a READ-ONLY list of the members of the user's current organization (organizationId), fetched SERVER-SIDE via the @workos-inc/node User Management API. Show each member's name, email, and role.
   - If the user ALSO has "members:invite", show an "Invite member" form (email input + submit) that sends an invitation to the current organization via a Next.js server action using the User Management API. No other actions (no remove, no role change).
   - If the user does NOT have "members:invite", show the list with no action buttons at all (pure read-only).

3. Else (no relevant permission):
   - Show a simple "You don't have access to view members" message.

Important requirements:
- NEVER expose WORKOS_API_KEY or any secret to the client. All WorkOS SDK calls and token generation must happen server-side (server components or server actions). The widget receives only the short-lived widget token.
- Add a "Team" link to the header nav in src/app/layout.tsx next to Home and Account.
- Use the existing @radix-ui/themes components for styling to match the current app.
- Keep the code clean and commented so I can follow what each part does.

After making changes, give me a short summary of which files you created/changed and how to test each role.

```

session management prompt

```
Add a per-organization absolute session timeout to this Next.js App Router app using @workos-inc/authkit-nextjs v2, following session-management security best practices. Read the WorkOS/authkit skill guides in .agents and .claude first and use the exact current v2 APIs — do not guess API shapes, and do NOT reimplement anything AuthKit already provides (secure session IDs, JWT validation, the auth session cookie, session regeneration). Only add what's described below.

GOAL: Sessions for one specific organization (Acme) must expire a fixed time after sign-in (an absolute timeout), while all other organizations keep the environment default. WorkOS has no per-org session setting, so enforce it in app code, keyed on the organizationId in the verified session.

CONFIG (already in .env.local):
- ACME_ORG_ID = the organization ID whose sessions must be capped
- ACME_SESSION_MAX_MINUTES = the cap in minutes (e.g. 1440 for 24h; may be set low for testing)

REQUIREMENTS:
1. Record login time securely. In src/app/callback/route.ts (currently `export const GET = handleAuth();`), use handleAuth's v2 success handling to set a cookie named "session_started_at" to the current timestamp when a user signs in. The cookie MUST be:
   - httpOnly: true
   - sameSite: "lax"
   - secure: true ONLY in production (so http://localhost still works in dev) — base this on process.env.NODE_ENV === "production"
   - path: "/"
   - contain ONLY the timestamp (no user data, no org id, nothing sensitive)
   Do not break the existing callback/redirect behavior.

2. Enforce the absolute timeout on authenticated requests. On each request to a protected route, if the signed-in user's organizationId === process.env.ACME_ORG_ID AND (now - session_started_at) > ACME_SESSION_MAX_MINUTES, then:
   - End the session using the authkit-nextjs v2 sign-out flow so the WorkOS session is actually terminated (not just deleting the local cookie),
   - Also clear the "session_started_at" cookie,
   - Redirect the user to sign in again with a clear indication their session expired (e.g. a query param like ?expired=1 that the sign-in/home page can show a friendly message for — graceful expiry, not an abrupt/confusing logout).
   Read organizationId ONLY from the verified session (withAuth), never from a spoofable source like the cookie. Prefer implementing enforcement in src/middleware.ts if v2 lets you read the authenticated session's organizationId there; otherwise implement a shared server-side guard using withAuth() that protected pages call. Choose whichever the skill docs support cleanly.

3. Clear "session_started_at" on normal logout too, so no stale timestamp lingers across logins. If there's an existing sign-out action (src/app/actions/signOut.ts), update it to also clear that cookie.

4. Other organizations must be completely unaffected (they keep the env default). Users with no organization context must never be logged out by this logic.

5. All logic server-side; never expose secrets to the client. Keep code clean and commented.

When done, tell me exactly which files you changed, where enforcement runs (middleware vs. server guard), how the "session expired" message is surfaced, and how ACME_SESSION_MAX_MINUTES affects timing for testing.
```
