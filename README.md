# MaintainIQ — AI-Powered QR Maintenance & Asset History Platform

Scan. Report. Diagnose. Maintain.

MaintainIQ gives every physical asset (projectors, ACs, generators, etc.) a digital identity with a QR-accessible public page, an issue-reporting workflow, automated technician assignment, and a permanent maintenance history.

**Live demo:** [add your Netlify URL here]
**GitHub repo:** [add your repo URL here]

---

## Track

Track B — Supabase Backend-as-a-Service (Frontend framework + Supabase for Auth, Database, and Storage — no custom backend server).

---

## Tech Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS v4
- **Backend:** Supabase (PostgreSQL database, Auth, Storage)
- **QR Codes:** qrcode.react
- **Deployment:** Netlify

---

## Features

- **Asset Management** — register, search, filter, and edit assets with a unique auto-generated code per asset
- **QR Code Generation** — every asset gets a scannable QR linking to its public status page, with copy-link and download options
- **Public Asset Page** — no login required; anyone scanning the QR can view safe asset info and report an issue
- **Rule-Based Issue Triage** — natural-language complaints are auto-classified into a title, category, priority, possible causes, and initial checks (no external AI API used — keyword-based classification, reviewable/editable by the user before submitting)
- **Automated Technician Assignment** — new issues are automatically assigned to a technician who has marked themselves "On Work"; unassigned issues can be manually assigned by an Admin
- **Technician Workflow** — status pipeline (Assigned → Inspection Started → Maintenance In Progress → Resolved), with a required maintenance note and optional evidence photo upload before resolving
- **Admin Dashboard** — view all issues, technician availability, and maintenance details (including evidence photos) for resolved issues
- **Permanent Asset History** — every meaningful action (registration, status change, assignment, resolution) is automatically logged to an append-only activity timeline

---

## User Roles

| Role | Access |
|---|---|
| **Admin** | Register/edit assets, view all issues, manually assign technicians, view maintenance details |
| **Technician** | Toggle On Work/Off Work availability, view and update their own assigned issues, resolve with notes/evidence |
| **Public Reporter** | No account needed — scans QR, views asset status, reports issues |

---

## Database Schema

5 tables in Supabase (PostgreSQL): `profiles`, `assets`, `issues`, `maintenance_logs`, `asset_history`.
Full schema available in `supabase_schema.sql` (plus follow-up migrations in the repo for the technician availability column and storage policies).

---

## Setup Instructions (Local Development)

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
   ```

3. In your Supabase project, run the SQL files in order (SQL Editor):
   - `supabase_schema.sql`
   - `supabase_migration_phase5678.sql`
   - `supabase_migration_storage_policy.sql`

4. In Supabase Dashboard → Storage, create a bucket named `evidence` (set to Public).

5. In Supabase Dashboard → Authentication → Providers → Email, turn OFF "Confirm email" for easier local testing.

6. Run the development server:
   ```bash
   npm run dev
   ```

---

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | [add demo admin email] | [add password] |
| Technician | [add demo technician email] | [add password] |

---

## Notes on AI Usage

Per hackathon requirements, this project uses AI assistance for development (code generation, debugging support), which is fully disclosed here. The AI Issue Triage feature itself uses a **rule-based keyword classifier** rather than a live AI API, since no AI API subscription was available — this fallback is explicitly permitted by the hackathon brief when secure AI integration hasn't been covered. All triage suggestions are shown to the user for review and editing before being saved.

---

## Known Limitations / Future Improvements

- Row Level Security (RLS) is currently simplified for demo purposes; production use would need stricter database-level authorization policies.
- Admin role is currently self-selectable at signup for demo convenience; a production version would restrict this.
- Technician auto-assignment picks a random available technician rather than load-balancing by current workload.
- No email/SMS notifications on assignment yet.
