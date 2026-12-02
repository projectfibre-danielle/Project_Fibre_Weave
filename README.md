# Project Fibre: Weave

A weaving draft making application made by a weaver for weavers — threading, tie-up, treadling, drawdown, yarn stash, warping/weaving companions, PNG export, and `.wif` import/export.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` if you want to customize `VITE_BASE_PATH` or prepare Supabase environment variables.
3. Start the dev server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Architecture Notes

- **Frontend**: React 18, Vite, Tailwind CSS, Radix UI / shadcn-style UI components, React Router, TanStack Query.
- **Draft & File Tools**: Interactive threading/tie-up/treadling/drawdown grids, copy/paste/repeat brackets, ombré & marled yarn effects, `html2canvas` PNG export, and `.wif` (Weaving Interchange Format 1.1) import/export.
- **Persistence**: Currently backed by a `localStorage` compatibility layer in `src/api/base44Client.js` matching the 7-table schema (`WeavingDraft`, `DraftRevision`, `LoomSetting`, `YarnStash`, `CompanionSession`, `ColorPalette`, `User`) ahead of Supabase integration.
