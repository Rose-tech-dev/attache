# Attaché

**Student placements, shared supervision, and attachment records in one place.**

[Project repository](https://github.com/Rose-tech-dev/attache)

![Attaché landing page](docs/images/attache-desktop.png)

Attaché connects students, universities, TVET colleges, and employers around
industrial attachments and internships in Kenya. Each role has its own
workspace while sharing the records needed to approve and supervise a placement.

| Role | What they can do |
| --- | --- |
| Student | Build a profile, upload a private CV, apply for opportunities, and track placement progress. |
| Employer | Publish opportunities, review applicants, supervise students, and sign weekly attachment records. |
| Institution | Confirm placements, assign supervisors, review attachment logbooks, and record school assessments. |

Attachments include an eight-week Monday-to-Friday logbook, weekly supervisor
comments and signatures, a final conduct evaluation, and school assessment
observations and grades. Students can preview the book before approval;
writing unlocks after an approved attachment placement. Internships have
placement tracking without an attachment logbook.

Attache currently runs locally. The PostgreSQL database, uploaded documents,
and database backups stay on your computer and are not part of this repository.
New organizations can register before their students join.

## Tech stack

- Next.js 16 (App Router) + TypeScript
- Tailwind CSS v4 — mobile-first
- PostgreSQL + Prisma 7 (via the `@prisma/adapter-pg` driver adapter)
- Auth.js (NextAuth v5), credentials provider, JWT sessions, RBAC
- Zod v4 for server-side validation on every mutation
- Argon2id password hashing (`@node-rs/argon2`)
- Private file storage: local disk outside the public web directory
- npm

## Prerequisites

- Node.js 24 LTS
- PostgreSQL 16+ installed natively on Windows and running as a local service

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and fill in real values:

   ```bash
   cp .env.example .env
   ```

   Set `DATABASE_URL` to your local PostgreSQL database. For example:

   ```env
   DATABASE_URL="postgresql://attache:YOUR_LOCAL_PASSWORD@127.0.0.1:5432/attache?schema=public"
   ```

   Replace `YOUR_LOCAL_PASSWORD` with the password you set for the `attache`
   database user. Use a URL-encoded password if it contains special characters.
   Generate a real `AUTH_SECRET` with:

   ```bash
   npx auth secret
   ```

3. Create a local database user and database. In SQL Shell (`psql`) or pgAdmin,
   connect as the PostgreSQL administrator and run these statements, replacing
   the example password with your own local development password:

   ```sql
   CREATE ROLE attache LOGIN PASSWORD 'YOUR_LOCAL_PASSWORD';
   CREATE DATABASE attache OWNER attache;
   ```

   Make sure the PostgreSQL Windows service is running before starting Attache.

4. Run migrations and generate the Prisma client:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

   `prisma generate` writes the client to `src/generated/prisma`, which is
   gitignored. Installation also generates the client; regenerate it after
   changing the schema.

5. Seed the database with sample data:

   ```bash
   npm run db:seed
   ```

   Seeding is optional and clears existing sample data. For an empty shared
   deployment, use `npm run db:catalog` to add course options without
   creating accounts or deleting records. Deployment never runs the demo seed.

6. Start the dev server:

   ```bash
   npm run dev
   ```

   Visit [http://localhost:3000](http://localhost:3000), or
   [http://localhost:3000/health](http://localhost:3000/health) to confirm
   the app can reach the database.

Other useful scripts: `npm run db:studio` (Prisma Studio, a DB browser GUI),
`npm run db:reset` (drop, recreate, migrate, and reseed).

## Seeded sample data

All seeded accounts share the password `Passuni` (dev-only — never
reuse in production).

| Email | Role | Notes |
|---|---|---|
| `jane.wanjiru@students.jkuat.ac.ke` | Student | JKUAT, BSc Computer Science, **active placement** at Safaricom with 3 logbook entries (2 approved, 1 pending) |
| `brian.otieno@kttc.ac.ke` | Student | Kenya Technical Trainers College (TVET), Diploma in ICT, has a pending application |
| `mercy.achieng@gmail.com` | Student | University of Nairobi, Bachelor of Commerce, **completed placement** at Equity Bank with both academic + industry assessments and a company review |
| `kevin.wafula@students.kcau.ac.ke` | Student | KCA University Main Campus, Bachelor of Business Information Technology, **fresh APPLIED application** to Deloitte's Audit & Assurance Internship — good for walking through shortlist → accept → confirm-placement yourself |
| `faith.kamau@students.kcau.ac.ke` | Student | KCA University Town Campus, BSc Actuarial Science, **SHORTLISTED** at KCB Bank's Finance & Actuarial Science Attachment |
| `registrar@jkuat.ac.ke` / `supervisor@uonbi.ac.ke` etc. | Institution staff | Verified institutions, can act as academic supervisors |
| `office@kttc.ac.ke` | Institution staff | Kenya Technical Trainers College — verified TVET |
| `admissions@kcau.ac.ke` | Institution staff | KCA University **Main Campus** — verified |
| `town.campus@kcau.ac.ke` | Institution staff | KCA University **Town Campus** (Nairobi CBD) — verified |
| `kitengela.campus@kcau.ac.ke` | Institution staff | KCA University **Kitengela Campus** (Kajiado) — verified |
| `western.campus@kcau.ac.ke` | Institution staff | KCA University **Western Campus** (Kisumu) — verified |
| Mombasa Technical Training Institute | — | Seeded **unverified** to demo the verification gate (no login seeded for it) |
| `hr@safaricom.co.ke`, `hr@craftsilicon.com`, `careers@equitybank.co.ke` | Company staff | Verified companies with open postings |
| `careers@kcbgroup.com` | Company staff | KCB Bank Group — verified; postings modeled on their real Management Trainee programme |
| `graduaterecruitment@deloitte.com` | Company staff | Deloitte East Africa — verified; postings modeled on their real Annual Graduate Recruitment programme |
| `hr@twiga.com` | Company staff | Twiga Foods — seeded **unverified** to demo the anti-scam gate |

**Every seeded account uses the same password: `Passuni`** (dev-only —
never reuse in production).

Institution and company `emailDomains`/`emailDomain` values (e.g.
`jkuat.ac.ke`, `safaricom.co.ke`, `kcau.ac.ke`, `kcbgroup.com`,
`deloitte.com`) are illustrative examples for exercising the
domain-recognition flow — confirm real domains before any production use.
KCA University's four campuses (Main/Ruaraka, Town/CBD, Kitengela, and
Western/Kisumu) are each modeled as a separate Institution record, since the
schema keys courses, students, and placements off a single institution — only
the Main Campus carries the shared `kcau.ac.ke` domain for auto-detection at
sign-up, so students at the other three campuses select their campus manually.

## Feature tour by role

**Student** — register (with automatic institution detection from your
email domain), edit profile + upload a CV, browse and filter postings
(by field/county/type/duration), apply, track applications, view your
active/past placements with live-computed duration, fill Monday–Friday daily
records in an eight-week logbook, submit a week for the assigned work supervisor’s
signature and behaviour rating, view assessments, and review companies you've been placed at.

**Institution** — register, see all your students with course + placement
status + duration at a glance, confirm a placement once a company accepts a
student (assigning an academic supervisor from your own staff and an
industry supervisor from the company's staff), view student logbooks
read-only, submit the academic assessment, export a combined
academic + industry assessment, and manage company partnerships.

**Company** — register (corporate email recommended — free webmail is
flagged), post attachments/internships, review applicants and move them
through the pipeline (shortlist/accept/reject), view intern logbooks; the assigned work supervisor can return a week for changes
or sign it digitally with a weekly behaviour rating, submit the industry assessment, and
manage institution partnerships.

## Workspace and account settings

The authenticated workspace uses the landing page’s white, ink and lime theme
with role navigation, a responsive sidebar, and Sign out at the bottom.

Settings includes Light/Dark/System color themes, comfortable/compact spacing,
default/large text, reduced motion, a role-appropriate start page, and reset.
These preferences are saved in this browser. Account settings supports current-
password verification before a password change and a JSON download containing
only the signed-in user's account and profile information. Password changes
immediately revoke all existing sessions. Settings also provides a separate
"Sign out all devices" control. Sessions have an absolute eight-hour lifetime.

## Eight-week logbook

The logbook and the detailed supervisor forms apply to attachments only.
Internships show placement details and do not expose logbook navigation,
entry forms, signatures, or attachment-assessment forms. These restrictions
are also enforced when saving.

Students save daily work, learning notes and whole hours for Monday through
Friday, then submit a complete week. Students without a confirmed placement can
preview all eight weeks; fields, saving and submission stay locked until their
school confirms an active placement. Week 1 is the calendar week containing the
placement start date; the current week uses the Nairobi calendar. An absence,
holiday or day before the placement starts can be recorded with 0 hours and an
explanation.

The school assigns the work supervisor through Students → placement supervisor
settings. Only that assigned company account can sign: a full name, explicit
confirmation, a weekly supervisor comment, and an overall behaviour rating (1–5) are required; a drawn signature
is optional. The record stores the authenticated signer, timestamp, rating and a
content fingerprint. Signed weeks are locked. The work supervisor can return an
unsigned submitted week with feedback so the student can revise and resubmit it.

Students, their employer and their school view the same daily records, weekly
signatures and behaviour-rating average. Earlier weekly notes remain intact and
can be upgraded by the student; an earlier approval is not treated as a digital
signature. Past placements remain available through My placement → Open logbook.

The final work-supervisor evaluation is listed at the end of an attachment
logbook. It covers attendance, punctuality, professional conduct, workplace
dress/PPE, communication, teamwork, initiative, reliability, work quality, and
workplace rules. Each area is rated 1–5, for a total out of 50. Submission unlocks
when all eight weeks are signed or the school marks the attachment complete.

The assigned school assessor records the supervision date, observations, a
comment, and five grades (0–10 each) for course knowledge, practical competence,
learning progress, work/attachment records, and professional communication.
The school total is out of 50. Students, the employer and the school can view
the submitted reports. The combined download remains pending until both
assessments are present.

Detailed attachment reports are stored separately from earlier general
assessments. The submitting account, assessor name/email, timestamp and revision
are recorded; current assessor assignments are rechecked under a database lock.
Earlier assessment records are preserved and remain available through the
assessment download.

For an existing local database, apply the additive migration and regenerate the
client, then restart the development server:

```bash
npx prisma migrate deploy
npm run db:generate
```

## Project structure

```
prisma/                       Prisma schema, seed script, migrations
prisma.config.ts               Prisma CLI config (datasource URL, seed command)
src/
  proxy.ts                     Route protection + per-request CSP nonce (Next 16's middleware replacement)
  app/
    (public)                    /, /health, /login, /register/*, /companies/[id]
    student/                    Student dashboard, postings, applications, placement, logbook, profile
    institution/                Institution dashboard, students, partnerships, profile
    company/                    Company dashboard, postings, interns, partnerships, profile
    api/                        NextAuth handler, domain-lookup, protected file serving, assessment export
  components/                  Shared UI, organized by feature area
  lib/
    actions/                    Server Actions (one file per domain: auth, profile, posting, application,
                                 placement, logbook, assessment, partnership, review)
    validation/                 Zod schemas, one per domain — every mutation validates through these
    auth.ts, rbac.ts            Auth.js config; server-side session/ownership helpers
    storage.ts                  File upload abstraction (local disk now, swappable for S3-compatible later)
    domain-match.ts             Email-domain recognition for onboarding trust signals
    rate-limit.ts                In-memory rate limiter for auth endpoints
  generated/prisma/            Generated Prisma client (gitignored, regenerate with `npm run db:generate`)
uploads/                       Local file storage for CVs (gitignored)
```

## Security

- Passwords hashed with Argon2id (`@node-rs/argon2`), never logged or stored
  in plaintext.
- **Every** Server Action and route handler re-checks the caller's role and
  resource ownership server-side — proxy-level redirects are UX only, never
  the authorization boundary. The consistent pattern: ownership is folded
  into the mutation's `WHERE` clause (e.g.
  `updateMany({ where: { id, companyId } })`) so a mismatched owner simply
  finds no row, with no separate check to forget.
- Form inputs are validated with Zod on the server (`src/lib/validation/*`);
  updates explicitly select the fields that each role may change.
- Prisma's parameterized queries throughout — no raw SQL built from user
  input.
- Login, registration, password changes, uploads, logbook writes, signatures,
  assessments, and domain lookup use shared PostgreSQL rate limits. Counters
  are atomic, persist across restarts, and expire automatically. Storage
  failures deny requests instead of silently disabling the limit. Keys are
  SHA-256 digests rather than raw email addresses or IP addresses.
- Login is limited by account as well as network identity. Unknown accounts
  still run Argon2 verification and return the same incorrect-credentials
  message. Existing passwords continue to work; login input is length-capped.
- JWTs are checked against the current account role and session version on
  every authenticated request. Password changes increment that version in
  the same database write as the new hash; stale sessions cannot regain
  access through session-update payloads.
- CSRF protection and secure/httpOnly/sameSite session cookies via Auth.js.
- File uploads: content-type is verified by inspecting magic bytes (never
  trusting the client's declared MIME type or filename), size-capped,
  written under a server-generated UUID filename outside any public path,
  and served through an authenticated, ownership-checked route
  (`/api/files/[...key]`) rather than being publicly exposed.
- Upload keys reject path traversal, Windows drive/alternate-stream syntax,
  encoded aliases, and backslashes. CVs are not cached and have a sandboxed
  content policy. Employers can access current CVs only through an applied,
  shortlisted, or accepted application; a withdrawn application cannot be
  reactivated by bypassing its disabled UI control. Concurrent CV uploads
  use a compare-and-swap update and clean up an unsuccessful replacement.
- Security headers on every response include `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and
  `Strict-Transport-Security`. Pages also receive a nonce-based
  `Content-Security-Policy` generated per-request in `src/proxy.ts`; private
  file responses use their own sandbox policy. See "A CSP lesson" below.
- Organization verification flags remain in legacy sample data. Company
  verification badges are not shown; there is no company-verification workflow.
  Email-domain recognition assists onboarding and never grants authorization.

### Before production

- Use HTTPS and a unique, random `AUTH_SECRET` for each deployment; keep it
  out of version control. Changing it signs out existing users.
- Forwarded IP headers are ignored by default. Only set
  `RATE_LIMIT_TRUSTED_IP_HEADER` when a trusted reverse proxy overwrites that
  header with a single validated client IP and direct access to the app is
  blocked. Without it, the network bucket is shared, while per-account
  limits still apply. See `.env.example` for supported header names.
- Keep local PostgreSQL bound to `127.0.0.1`. Hosted environments should use
  managed PostgreSQL with separate production credentials.
- Run `npm run audit:security` alongside the tests when updating packages.
  The `@prisma/config` override keeps its pinned Effect dependency on the
  patched 3.22.5 release; remove the override when upstream no longer pins
  the affected version. Never use `npm audit fix --force` without reviewing
  the proposed compatibility changes.
- The seed script's domains (`jkuat.ac.ke`, `safaricom.co.ke`, etc.) are
  illustrative — verify real institution/company domains before relying on
  them for trust signals in production.
- File storage is local disk. The `Storage` interface in `src/lib/storage.ts`
  is written so swapping to S3-compatible storage only touches that one
  file.

### A CSP lesson (worth knowing if you touch `proxy.ts`)

An earlier version of this app set a static `Content-Security-Policy` header
in `next.config.ts` with `script-src 'self'` and no `'unsafe-inline'`. It
passed every `curl`-based check (right status codes, right HTML) but — caught
only once tested in a real browser — it silently blocked Next.js's own
inline hydration scripts, breaking **all** client-side interactivity
(nothing was clickable, no form worked). The fix was to move the CSP into
`src/proxy.ts`, generate a fresh nonce per request, and let Next.js
auto-stamp its own framework scripts with that nonce (Next's documented
pattern for this). All pages here are already dynamically rendered — the
root layout reads the session on every request — so this doesn't cost any
static-rendering optimization. **Lesson for future changes**: if you modify
the CSP, verify it in an actual browser (or headless one), not just via curl.

## What's implemented, phase by phase

- **Phase 0 — Foundation**: Next.js/TS/Tailwind scaffold, full Prisma schema,
  local PostgreSQL setup, seed data, `/health` check, baseline headers.
- **Phase 1 — Auth & profiles**: registration/login for all three roles,
  Argon2 hashing, JWT sessions, server-side RBAC, profile CRUD, CV upload,
  email-domain recognition and auto-verification.
- **Phase 2 — Postings & applications**: company CRUD on postings, student
  browse/filter/paginate, apply, application status pipeline, withdraw.
- **Phase 3 — Placements & supervisors**: institution confirms a placement
  from an accepted application, assigns academic/industry supervisors,
  live-computed duration and course shown prominently.
- **Phase 4 — Digital logbook**: eight Monday–Friday weeks, daily drafts,
  weekly submission, assigned work-supervisor signatures and 1–5 behaviour
  ratings, signed-record locking, and shared institution/employer/student views.
- **Phase 5 — Assessments**: shared 5-criterion rubric (0–10 each, 50 max),
  separate academic/industry submissions, computed totals, combined
  text-file export for institutions.
- **Phase 6 — Dashboards, partnerships, reviews**: institution dashboard with
  placement-rate-per-course analytics, institution↔company partnership
  proposals/acceptance, student reviews shown on public company profiles.

## Testing notes

```bash
npm run test
npm run test:integration
npm run lint
npm run build
```

The unit suite covers preference validation and role-safe redirects, password
verification and hashing, account-export field allowlists, Nairobi calendar weeks,
daily-record validation, ownership, revisions, weekly signatures, consent, ratings,
and signed-record locking.

The integration suite needs the configured local PostgreSQL database and existing
sample placement/accounts. It verifies real saves, supervisor reassignment during
signing and signed-record locking inside a transaction that always rolls back.

Browser QA in local Chrome covers all three roles, desktop and phone layouts,
settings persistence and reset, account download, password validation, filtering,
daily draft/save/submit, return for changes, a drawn signature, shared school and
student visibility, and Sign out. The marked browser-QA logbook entry was removed;
existing logbooks and credentials were checked unchanged.

Security regression tests cover strict upload keys on Windows and Linux,
untrusted proxy headers, redirect validation, bounded login input, session
expiry and revocation, concurrent persistent rate limits, and atomic password
replacement. Credential integration checks roll back their transaction.

Security browser QA exercises actual uploads, all three roles, direct Server
Action replay, rejected cross-site requests, withdrawn applications, two live
sessions, repeated password guesses, and persistence after restarting the app.
The temporary posting, applications, and synthetic CV are removed afterward;
original records and password hashes are checked unchanged. Sign-out testing
can increment a demo account's session version. Load testing and external
penetration testing are outside these checks.

Runtime upload paths are explicitly excluded from Turbopack file tracing so
the source tree and private local files are not bundled as upload assets.

## A note on the framework versions

This project uses Next.js 16 and Prisma 7. When extending the codebase,
follow these framework conventions:

- `middleware.ts` is renamed to `proxy.ts` (exported function `proxy`, or a
  default export) — see `src/proxy.ts`.
- `params` and `searchParams` are `Promise`s in every page/layout/route
  handler now (`await props.params`).
- Prisma's client generator (`prisma-client`, not the old `prisma-client-js`)
  requires an explicit driver adapter — see `@prisma/adapter-pg` usage in
  `src/lib/prisma.ts` and `prisma/seed.ts` — and generates into
  `src/generated/prisma` rather than `node_modules`.
- Prisma's datasource URL lives in `prisma.config.ts`, not directly in
  `schema.prisma`.
