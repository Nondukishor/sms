import Link from "next/link";
import { GraduationCap, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BottomNav, SidebarNav } from "@/components/workspace/nav";
import { availableSections } from "@/components/workspace/sections";
import { roleLabels } from "@/lib/auth/validation";
import { linkedStudent, workspaceAccount } from "@/lib/auth/workspace";
import { database } from "@/lib/db";
import { cn } from "@/lib/utils";

function initials(name: string) {
  const parts = name.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

const chromeButton =
  "grid size-11 shrink-0 place-items-center rounded-lg text-sidebar-foreground outline-none transition-[background-color,color,transform] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring active:scale-95 [&_svg]:size-[18px]";

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      prefetch={false}
      className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <GraduationCap aria-hidden="true" className="size-5" />
      </span>
      <span
        className={cn(
          "flex min-w-0 flex-col leading-tight",
          !compact && "max-lg:sr-only",
        )}
      >
        <span className="w-fit truncate rounded-sm bg-highlight px-1 font-semibold tracking-tight text-sidebar-accent-foreground">
          SMS
        </span>
        <span className="truncate text-xs text-sidebar-foreground">
          Student Management System
        </span>
      </span>
    </Link>
  );
}

function SignOut() {
  return (
    <form method="post" action="/api/auth/logout">
      <button
        type="submit"
        className={chromeButton}
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut aria-hidden="true" />
      </button>
    </form>
  );
}

export default async function WorkspaceLayout({ children }: LayoutProps<"/">) {
  const account = await workspaceAccount();
  const db = database();
  const [profile, hasPicture, student] = await Promise.all([
    db.account.findUnique({
      where: { id: account.id },
      select: { displayName: true },
    }),
    db.account.count({
      where: { id: account.id, profilePicture: { not: null } },
    }),
    linkedStudent(account.studentId),
  ]);
  const name = profile?.displayName ?? student?.fullName ?? account.email;
  const sections = availableSections(account);

  const avatar = (
    <Avatar className="after:border-sidebar-border">
      {hasPicture > 0 && <AvatarImage src="/api/profile" alt="" />}
      <AvatarFallback className="bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[4.5rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        href="#main-content"
      >
        Skip to content
      </a>

      {/* Tablet and desktop: the sidebar always sits on the left. */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r border-sidebar-border bg-sidebar px-3 py-5 text-sidebar-foreground md:flex lg:px-4">
        <div className="flex justify-center lg:justify-start lg:px-1">
          <Brand />
        </div>
        <SidebarNav items={sections} />
        <div className="mt-auto flex flex-col items-center gap-2 border-t border-sidebar-border pt-4 lg:flex-row">
          <Link
            href="/profile"
            prefetch={false}
            title="Profile"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {avatar}
            <span className="flex min-w-0 flex-col leading-tight max-lg:sr-only">
              <span className="truncate text-sm font-medium text-sidebar-accent-foreground">
                {name}
              </span>
              <span className="truncate text-xs">
                {roleLabels[account.role]}
              </span>
            </span>
          </Link>
          <SignOut />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Phones: a compact header; navigation moves to the bottom bar. */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar/90 pr-1.5 pl-4 text-sidebar-foreground backdrop-blur md:hidden">
          <Brand compact />
          <div className="flex items-center">
            <Link
              href="/profile"
              prefetch={false}
              aria-label={"Profile: " + name}
              className={chromeButton}
            >
              {avatar}
            </Link>
            <SignOut />
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 md:px-8 md:pt-8 md:pb-12"
        >
          {children}
        </main>
      </div>

      <BottomNav items={sections.filter((item) => item !== "profile")} />
    </div>
  );
}
