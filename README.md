# Student Registry

A Registry demo for student enrolment, fees and payments, assessment submissions, and marksheets. The Staff workspace manages records. The Student workspace shows the selected student’s assessments, files, and published marksheet.

## Run with Docker Compose

From this directory, with Docker and its Compose plugin installed:

```sh
cp .env.example .env
docker compose up --build -d --wait
docker compose exec app npm run db:seed
```

Open <http://localhost:3100>. The seed command adds five fictional students, two programmes, fee and payment records, assessments in three submission states, and both published and withheld results. Running it again preserves edits to existing demo students. Seed deadlines are relative to the first run.

Use **Demo view** in the header to choose Staff or a student, then select **Switch**. Start with Amira Rahman for an overdue fee and a published marksheet, or Daniel Chowdhury for a paid fee and a withheld marksheet. In Student → Assessments, Data Modelling Portfolio starts open for on-time uploads, Research Methods Report accepts late first uploads, and Academic Writing Review is closed.

`docker compose down` stops and removes the containers. The named database volume keeps records and uploaded files when containers are recreated. Prisma applies migrations before the app starts.

### Environment variables

| Variable                                            | Purpose                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Local PostgreSQL database and credentials. Use URL-safe characters in the Compose credentials.                      |
| `DATABASE_URL`                                      | Prisma connection string for host development. Compose supplies an internal connection string to its app container. |
| `APP_PORT`                                          | Host port for the Compose app. The default is `3100`.                                                               |

The supplied credentials are for local development. The Compose app listens on loopback. The role switch is a demo feature that allows reviewers to impersonate any demo student. Use synthetic data in this application.

## Registry rules

- **Enrolment.** Programme and status filters combine with case-insensitive name or student ID search. Student IDs use the starting academic year and a database sequence. IDs stay stable when a student record changes. Email addresses are normalized and unique.
- **Fees.** Staff choose the due date when assigning the programme’s current fee. The amount is saved on the student record as an obligation. Payments use exact decimal arithmetic in BDT and cannot exceed the balance. Payment references are unique per student. A positive balance is overdue beginning the UTC day after its due date.
- **Submissions.** Students can upload one PDF or DOCX per assessment, up to 5 MB. They can replace it while the assessment is open and before its UTC deadline. At and after the deadline, a first upload is marked late until staff close the assessment. File bytes and metadata are saved in PostgreSQL in one operation. Downloads are served as attachments and checked against the active demo view.
- **Results.** Staff can enter grades from 0 to 100 with up to two decimal places. Classifications are Distinction at 70 or above, Merit at 60 or above, Pass at 40 or above, and Fail below 40. Publication applies to the whole student marksheet. Staff withhold it before making changes and republish it when ready.

## Develop and verify

Use Node.js 26.13.1 and `npm ci`. Copy `.env.example` to `.env` if it does not exist. To run Next.js on the host with a Compose database:

```sh
docker compose -f compose.yaml -f compose.host.yaml up -d db
npm run db:deploy
npm run db:seed
npm run dev
```

Run `npm run check` for formatting, ESLint, and TypeScript. Run `npm run build` for the production build. Husky checks staged files and Commitlint validates Conventional Commit messages.

Next.js 16.4.6, React 19.3.1, PostgreSQL 19.0, Prisma 7.10.1, Tailwind CSS 4.3.5, and shadcn/ui 4.23.1 are recorded in the project configuration and lockfile. Prisma 7 is the stable CLI and client line used by this project. ESLint 9 and TypeScript 6 match the ranges supported by the Next.js ESLint plugins.

The [project rules](AGENTS.md) describe code ownership and validation. Next.js DevTools MCP and shadcn MCP are configured for Codex. The shadcn skill is under `.agents/skills`.

## AI use

Codex helped turn the assessment into a plan, scaffold the project, implement the schema, UI and server rules, and run the Compose and workflow checks. The main design choices were the demo role switch, staff-selected fee due dates, a staff-controlled assessment close action, and withholding before marksheet corrections. Database constraints and application checks enforce the corresponding data rules.
