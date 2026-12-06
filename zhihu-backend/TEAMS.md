# Zhihu edition team service v2

This service belongs only to `little-trail-zhihu-api`. Do not deploy it to the original or Hong Kong Worker.

The existing `WENYE_QUOTA` Durable Object binding routes `/teams/*` to the dedicated named object `teams-v2`. Its SQLite tables `wenye_teams` and `wenye_team_limits` are separate from paid-model reservations in `global-v1`. No new binding, migration of personal data, or sharing of journal content is required.

- Team-specific random 256-bit browser credentials; server stores SHA-256 hashes only. One browser can hold identities for multiple teams with different roles.
- Invitation codes submit a pending application. Only that team's captain can approve, reject, remove members, rotate invitations, publish notices, or edit routes. Inviting means sharing a code/link; it does not silently enroll another person.
- Pending applicants see their own status only. Approved members see team routes and notices and can choose a route. A captain manages up to 30 routes per team.
- Route sharing allows only title, description, destination, route segment, date and meeting point. Health, body metrics, private preferences, equipment inventories and journal records are not copied. The captain explicitly selects any route fields to publish.
- Using a team route creates a separate personal draft. Existing drafts are preserved, and later captain edits do not silently overwrite personal drafts.
- Solo and informal friends can plan without joining any team. Team participant lists record explicit opt-ins only.
- Existing planner authorization, Turnstile and quotas remain intact. Team endpoints enforce allowed Origins, bearer membership and durable per-IP rate limits independently; they make no model calls.

Tests: `node --test zhihu-backend/*.test.mjs`. The UI workflow runs two isolated browser profiles against this production handler using an in-memory SQLite test server. Test memberships and routes never enter production.
