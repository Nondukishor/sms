# Student Registry

A Registry demo for student enrolment, fees and payments, assessment submissions, and marksheets. The Staff workspace manages records. The Student workspace shows the signed-in student’s own assessments, files, and published marksheet.

## Interviewer quick start

Run commands from the `student-registry` directory. Choose either setup below. Both run the same database migrations and seed the same demo accounts.

### Configure the local environment

These commands use a POSIX shell. Install OpenSSL, then run this once from the project directory. The commands preserve an existing `.env` and generate a signing key only if it is missing.

```sh
test -f .env || cp .env.example .env
if ! grep -Eq '^SESSION_JWT_SECRET=.+$' .env; then
  printf '\nSESSION_JWT_SECRET=%s\n' "$(openssl rand -hex 32)" >> .env
fi
```

### Option 1 · Docker Compose

**Prerequisites:** Docker Engine or Docker Desktop with the Docker Compose plugin.

```sh
docker compose up --build -d --wait
docker compose exec -T app npm run db:seed
```

Open [the sign-in page](http://localhost:3100/login). Compose starts PostgreSQL and applies migrations before launching the app. To run the seed again, repeat the last command. Use `docker compose down` to stop the app and database. The named volume retains records and uploaded files.

### Option 2 · Without Docker

**Prerequisites:** Node.js 26.13.1 with npm, a running PostgreSQL server (tested with native 17 and Compose 19.0). Create a development database owned by a local database user with permission to create tables and apply migrations.

For example, in `psql` as a local PostgreSQL administrator:

```sql
CREATE ROLE registry LOGIN PASSWORD 'registry_local';
CREATE DATABASE registry OWNER registry;
```

Then configure and run the project:

```sh
npm ci
npm run db:deploy
npm run db:generate
npm run db:seed
npm run dev -- --hostname 127.0.0.1 --port 3100
```

The example `DATABASE_URL` matches the SQL example. Edit it before running the database commands if your PostgreSQL host, port, database, or credentials differ. Open [the sign-in page](http://localhost:3100/login). To seed again, run `npm run db:seed` from the project directory. Press Ctrl+C to stop the local application.

If port 3100 is in use, stop the other app or change `APP_PORT` for Compose or `--port` for native development. Use the corresponding port in the sign-in URL.

### Seeded sign-in credentials

| Role                   | Email                              | Password            |
| ---------------------- | ---------------------------------- | ------------------- |
| Registry Administrator | `demo-admin-2f3cac@example.test`   | `Demo!XNHnaBioN1Gi` |
| Staff                  | `demo-staff-2f3cac@example.test`   | `Demo!ncst0QdY8vo1` |
| Student                | `demo-student-2f3cac@example.test` | `Demo!AR5TbtATbuQJ` |

These are public demo credentials for an isolated local database with fictional records. Keep real credentials and the local `.env` file out of Git. All three can sign in immediately after seeding a fresh database. The seed preserves existing records and passwords on reruns. Assessment deadlines are relative to the first run.

### Suggested review

1. Sign in as **Staff** to search the student directory and review Amira Rahman’s overdue fee or Daniel Chowdhury’s paid fee.
2. Sign in as **Student** to see the seeded assessment states. Data Modelling Portfolio starts open for on-time uploads, Research Methods Report accepts late first uploads, and Academic Writing Review is closed. The fresh seed also publishes a sample grade for Demo Student.
3. Sign in as **Registry Administrator** to review Staff and Registry Administrator registrations under **Account approvals**. To give a student access, open their record from **Students**, confirm the student’s identity, and select **Create sign-up link**. Give the link only to that student. It works once, expires in seven days, and requires the email on the student record.

### Environment variables

| Variable                                            | Purpose                                                                                                                                |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Local PostgreSQL database and credentials. Use URL-safe characters in the Compose credentials.                                         |
| `DATABASE_URL`                                      | Prisma connection string for host development. Compose supplies an internal connection string to its app container.                    |
| `APP_PORT`                                          | Host port for the Compose app. The default is `3100`.                                                                                  |
| `SESSION_JWT_SECRET`                                | Required 32-byte random signing key encoded as 64 hexadecimal characters. Keep it private and use the same value across app instances. |

The supplied database credentials are for local development. The Compose app listens on loopback. New passwords require 6–128 characters, an uppercase letter, a lowercase letter, and a special character. Passwords are hashed with scrypt. The app signs session JWTs and stores them in an HttpOnly cookie. Sessions expire after eight hours. Sign-out revokes the database session immediately. Login and signup attempts are limited within the single app process. Use synthetic data in this local assessment deployment.

Changing the signing key invalidates active sessions. Restart the app after changing it.

## Registry rules

- **Enrolment.** Programme and status filters combine with case-insensitive name or student ID search. Student IDs use the starting academic year and a database sequence. IDs stay stable when a student record changes. Email addresses are normalized and unique.
- **Fees.** Staff choose the due date when assigning the programme’s current fee. The amount is saved on the student record as an obligation. Payments use exact decimal arithmetic in BDT and cannot exceed the balance. Payment references are unique per student. A positive balance is overdue beginning the UTC day after its due date.
- **Submissions.** Students can upload one PDF or DOCX per assessment, up to 5 MB. They can replace it while the assessment is open and before its UTC deadline. At and after the deadline, a first upload is marked late until staff close the assessment. File bytes and metadata are saved in PostgreSQL in one operation. Downloads are served as attachments and checked against the signed-in account.
- **Results.** Staff can enter grades from 0 to 100 with up to two decimal places. Classifications are Distinction at 70 or above, Merit at 60 or above, Pass at 40 or above, and Fail below 40. Publication applies to the whole student marksheet. Staff withhold it before making changes and republish it when ready.

## Interface and usability additions

These go beyond the core requirements so reviewers can see and use each workflow more easily.

### Navigation and pages

- **One page per section.** Each workspace area is its own App Router page under the `src/app/(workspace)` route group. A shared layout holds the navigation, so a record can be bookmarked or shared by URL.

  | Area              | Routes                                                            |
  | ----------------- | ----------------------------------------------------------------- |
  | Overview          | `/`                                                               |
  | Students          | `/students`, `/students/new`, `/students/[id]`                    |
  | Fees and payments | `/fees`, `/fees/[studentId]`                                      |
  | Assessments       | `/assessments`, `/assessments/new`, `/assessments/[assessmentId]` |
  | Results           | `/results`, `/results/[studentId]`                                |
  | Account approvals | `/accounts` (Registry Administrator)                              |
  | Profile           | `/profile`                                                        |

- **Access checked on every page.** Each page confirms the signed-in role. Students and pending accounts return to the overview from staff pages, and an unknown record returns a 404 page.
- **Sidebar on the left.** On tablets the sidebar is an icon rail, and on desktop it shows labels. The signed-in account and sign-out sit at its foot, and the current section is highlighted.
- **Bottom navigation on phones.** Phones get a compact header and a fixed bottom bar. When an account has more than five sections, the extra ones fold into **More**. The bar stays clear of the iPhone home indicator.

### Tables and lists

- **Pagination.** Lists show ten rows per page, using the `?page=` URL parameter so a page can be linked. Pages are loaded from the database, and filters stay applied while paging. Detail pages page their own tables separately: payment history (`?payments=`), assessment submissions (`?submissions=`), and grade entry (`?grades=`).
- **Responsive tables.** When a table has less than about 700 px of room, it becomes stacked cards. Each value is labelled with its column name, and nothing scrolls sideways.
- **Readable figures.** Money and counts are right-aligned with aligned digits. Student IDs and payment references use a monospace font, and the open record is highlighted in its register.

### Feedback and forms

- **Clear outcomes.** Success and error messages appear under the page heading after every form. Status badges use one colour scheme for enrolment, fee, submission, and publication states, and each empty list says what to do next.
- **No double submissions.** Submit buttons show a spinner and disable themselves while a request is in progress, so a slow payment cannot be recorded twice.
- **Fee record summary.** A fee record shows the assigned fee, total paid, balance, and due date, with a progress bar for the amount paid. Overdue balances are shown in red.
- **Directory filters.** The student directory shows a result count and a **Clear** link when filters are applied.
- **Profile in the header.** The header shows the account's initials, or its profile picture once one is uploaded, and links to the profile page.

### Visual design and accessibility

- **One component set.** Screens are built from shadcn/ui components such as Card, Table, Badge, Alert, Empty, Input, Native Select, Pagination, Avatar, Progress, and Dropdown Menu. Colours, radii, and status tones are theme tokens in `src/app/globals.css`, with no hard-coded colours in the screens.
- **Visual theme.** The near-black navigation, lime accent, Manrope text, and JetBrains Mono figures were chosen with the design-taste skill. Linked cards lift slightly on hover, and buttons press in when clicked.
- **Accessibility.** The app includes a skip link and visible focus rings. Icon-only controls have labels, and the current page is announced. Phone navigation buttons are at least 44 px tall, and tables remain proper tables for screen readers on every screen size.

## Develop and verify

Run `npm test` for unit tests. They run locally without Docker or a database connection. Run `npm run check` for formatting, ESLint, and TypeScript. Run `npm run build` for the production build. Husky checks staged files and Commitlint validates Conventional Commit messages.

Next.js 16.4.6, React 19.3.1, PostgreSQL 19.0, Prisma 7.10.1, Tailwind CSS 4.3.5, and shadcn/ui 4.23.1 are recorded in the project configuration and lockfile. Prisma 7 is the stable CLI and client line used by this project. ESLint 9 and TypeScript 6 match the ranges supported by the Next.js ESLint plugins.

The [project rules](AGENTS.md) describe code ownership and validation. Next.js DevTools MCP and shadcn MCP are configured for Codex. The shadcn skill is under `.agents/skills`. The design-taste skill used for the interface theme is pinned in `skills-lock.json` and is not committed. Run `npm test` to include the pagination unit tests.

## AI use

Codex helped turn the assessment into a plan, scaffold the project, implement the schema, UI and server rules, and run the Compose and workflow checks. The main design choices were staff approval for Registry signups, staff-issued sign-up links for students, staff-selected fee due dates, a staff-controlled assessment close action, and withholding before marksheet corrections. Database constraints and application checks enforce the corresponding data rules. Claude Code later helped with the interface work described in [Interface and usability additions](#interface-and-usability-additions). It also helped split the workspace into App Router pages and add pagination and the responsive layout.
