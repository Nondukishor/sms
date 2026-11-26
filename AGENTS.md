<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Student Registry

- Organize code by enrolment, fees, assessments, and results. Keep React components focused on rendering and interaction.
- Validate input on the server. Enforce uniqueness and relationships in PostgreSQL. Use transactions when one operation changes several records that must agree.
- Keep deadline, payment, and publication rules with the workflow that owns them. Reuse a rule when callers need the same behavior.
- Apply SOLID where it clarifies ownership. Give each module one responsibility and add interfaces only where callers need a real boundary.
- Run format, lint, type checks, and the build before handoff. Use Conventional Commits.
- For Tailwind utility and theme syntax, use the Tailwind CSS documentation at https://tailwindcss.com/docs. Use the project shadcn skill for component and styling conventions.
