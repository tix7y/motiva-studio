# Motiva Studio

A Russian-language motion design workspace for inspecting web interfaces, organizing source files and applying curated animation patterns.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS 4
- Framer Motion
- Supabase Auth, Postgres, and private Storage

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the Motiva Studio Supabase project.
3. Install dependencies with `npm install`.
4. Start with `npm run dev`.

Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_` variable or browser code.

## Current scope

The first iteration includes email/password auth, a private per-user project file bucket, project metadata, a motion pattern catalog and a responsive studio shell. URL intake currently stores and validates an HTTPS source URL; remote page crawling and automated source rewriting require a separately secured server-side worker and are not represented as completed.
