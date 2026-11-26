import Link from "next/link";
import { Suspense } from "react";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Users,
  Wallet,
} from "lucide-react";
import { Assessments } from "@/components/registry/assessments";
import { Fees } from "@/components/registry/fees";
import { Overview } from "@/components/registry/overview";
import { Results } from "@/components/registry/results";
import { StudentIdentity, Students } from "@/components/registry/students";
import { Empty, Form, Panel, Submit } from "@/components/registry/ui";
import { database } from "@/lib/db";
import { demoView } from "@/lib/registry/demo";
import { parseId } from "@/lib/registry/input";

const tabs = {
  overview: { label: "Overview", icon: LayoutDashboard },
  students: { label: "Students", icon: Users },
  fees: { label: "Fees & payments", icon: Wallet },
  assessments: { label: "Assessments", icon: ClipboardList },
  results: { label: "Results", icon: BookOpen },
} as const;

type Search = PageProps<"/">["searchParams"];
type Tab = keyof typeof tabs;

function value(input: string | string[] | undefined) {
  return typeof input === "string" ? input : undefined;
}

async function Workspace({ searchParams }: { searchParams: Search }) {
  const [params, view] = await Promise.all([searchParams, demoView()]);
  const available: Tab[] = view.staff
    ? ["overview", "students", "fees", "assessments", "results"]
    : ["overview", "assessments", "results"];
  const requested = value(params.tab) as Tab | undefined;
  const tab =
    requested && available.includes(requested) ? requested : "overview";
  const selectedStudentId = parseId(value(params.student));
  const assessmentId = parseId(value(params.assessment));
  const create = value(params.new) === "1";
  const message = value(params.message)?.slice(0, 250);
  const error = value(params.error)?.slice(0, 250);
  const db = database();
  const [people, student] = await Promise.all([
    db.student.findMany({
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true },
    }),
    view.studentId
      ? db.student.findUnique({
          where: { id: view.studentId },
          select: {
            id: true,
            code: true,
            fullName: true,
            programme: { select: { name: true } },
            birthDate: true,
            status: true,
          },
        })
      : null,
  ]);

  let content;
  if (view.staff) {
    switch (tab) {
      case "students":
        content = (
          <Students
            id={selectedStudentId}
            create={create}
            search={value(params.q)?.slice(0, 100).trim() ?? ""}
            programme={value(params.programme)}
            status={value(params.status)}
          />
        );
        break;
      case "fees":
        content = <Fees id={selectedStudentId} />;
        break;
      case "assessments":
        content = <Assessments assessmentId={assessmentId} create={create} />;
        break;
      case "results":
        content = <Results id={selectedStudentId} />;
        break;
      default:
        content = <Overview />;
    }
  } else if (!student) {
    content = (
      <Panel title="Student view">
        <Empty>Choose a demo student to open their workspace.</Empty>
      </Panel>
    );
  } else if (tab === "assessments") {
    content = <Assessments studentId={student.id} create={false} />;
  } else if (tab === "results") {
    content = <Results id={student.id} studentView />;
  } else {
    content = (
      <Panel title="Student profile">
        <StudentIdentity student={student} />
      </Panel>
    );
  }

  return (
    <div className="registry-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="registry-sidebar">
        <Link href="/" prefetch={false} className="registry-brand">
          <span className="brand-icon">
            <GraduationCap size={21} aria-hidden="true" />
          </span>
          <span>
            Student Registry<small>Academic administration</small>
          </span>
        </Link>
        <nav aria-label="Registry navigation">
          {available.map((item) => {
            const { label, icon: Icon } = tabs[item];
            return (
              <Link
                key={item}
                href={item === "overview" ? "/" : "/?tab=" + item}
                prefetch={false}
                aria-current={tab === item ? "page" : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="registry-body">
        <header className="registry-topbar">
          <span className="workspace-label">
            {view.staff ? "Staff workspace" : "Student workspace"}
          </span>
          <Form action="view" className="role-form">
            <label htmlFor="demo-view">Demo view</label>
            <select
              id="demo-view"
              name="view"
              defaultValue={view.staff ? "staff" : (student?.id ?? "student")}
            >
              <option value="staff">Staff</option>
              <option value="student">Student · choose person</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  Student · {person.fullName}
                </option>
              ))}
            </select>
            <Submit variant="outline" small>
              Switch
            </Submit>
          </Form>
        </header>
        <main id="main-content" className="registry-main">
          <div className="page-heading">
            <h1>
              {tab === "overview" && student
                ? student.fullName
                : tabs[tab].label}
            </h1>
            {tab === "overview" && view.staff && (
              <p>
                Monitor current activity and follow up on outstanding balances.
              </p>
            )}
          </div>
          {error && (
            <div className="notice notice-error" role="alert">
              {error}
            </div>
          )}
          {message && (
            <div className="notice notice-success" role="status">
              {message}
            </div>
          )}
          {content}
        </main>
      </div>
    </div>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <main className="loading-workspace">Loading the student registry…</main>
      }
    >
      <Workspace searchParams={searchParams} />
    </Suspense>
  );
}
