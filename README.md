# Project Fibre: Weave

A weaving draft application made by a weaver, for weavers — live at **[weave.projectfibre.com](https://weave.projectfibre.com)**.

## Features

- **Draft Editor:** Interactive threading, tie-up, treadling, and drawdown grids with copy/paste, repeat brackets, and ombré & marled yarn effects.
- **Draft Library & Revisions:** Save, organize, and track drafts and completed projects.
- **Warping & Weaving Companions:** Step-by-step loom companions to guide warping and weaving sessions.
- **Yarn Stash & Color Palettes:** Manage yarn inventory and custom color palettes alongside your drafts.
- **Import & Export:** Export drafts as PNG images (`html2canvas`) and import/export `.wif` (Weaving Interchange Format 1.1) files.
- **Account & Privacy Controls:** Supports Google OAuth and email/password authentication, secure email change confirmation, and self-service account deletion.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Radix UI components, React Router, TanStack Query
- **Backend & Auth:** Supabase (Authentication + PostgreSQL with Row Level Security)
- **Hosting:** Static build compatible with GitHub Pages and custom domains

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your own Supabase project values:
   ```env
   VITE_BASE_PATH=/
   VITE_SUPABASE_URL=
   VITE_SUPABASE_ANON_KEY=
   # Optional public feedback/bug-report URL (leave empty or "disabled" for mailto/copy fallback)
   VITE_FEEDBACK_ENDPOINT=
   ```
   > Never commit `.env.local` or any private/service-role keys. Only public client configuration belongs in `VITE_*` variables.

3. **Set up your database (optional for full features):**
   Run `supabase/schema.sql` in your own Supabase project's SQL Editor to create the tables, policies, and functions.

4. **Start the dev server (port 3000):**
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Create a production static build in `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint checks
- `npm run typecheck` — Run JavaScript/TypeScript project type checks

## Data Security & Privacy

- All user-owned records in Supabase are protected with **Row Level Security (RLS)** so signed-in users can only access their own data.
- See the live [Privacy Policy](https://weave.projectfibre.com/privacy) for details on what data is collected, how it is stored, and how to export or delete your account.

## Contact

Questions, feedback, or bug reports? Visit the [Contact page](https://weave.projectfibre.com/contact) on Project Fibre: Weave.

## License

Copyright © 2026 Project Fibre: Weave. **All Rights Reserved.**

See [`LICENSE`](./LICENSE) for full details. The **Project Fibre: Weave** name, logo, and branding may not be used without written permission.
