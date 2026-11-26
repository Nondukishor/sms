import {
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import {
  canApproveRegistryAccounts,
  canManageRegistry,
} from "@/lib/auth/access";
import type { AccountRole } from "@/generated/prisma/client";

export const sections = {
  overview: {
    href: "/",
    short: "Home",
    label: "Overview",
    icon: LayoutDashboard,
    staff: "Monitor current activity and follow up on outstanding balances.",
    student: "Your student record at a glance.",
  },
  students: {
    href: "/students",
    short: "Students",
    label: "Students",
    icon: Users,
    staff: "Search, enrol, and update student records.",
    student: "",
  },
  fees: {
    href: "/fees",
    short: "Fees",
    label: "Fees & payments",
    icon: Wallet,
    staff: "Assign programme fees and record payments.",
    student: "",
  },
  assessments: {
    href: "/assessments",
    short: "Assessments",
    label: "Assessments",
    icon: ClipboardList,
    staff: "Create assessments and review student submissions.",
    student: "Upload your work before each deadline.",
  },
  results: {
    href: "/results",
    short: "Results",
    label: "Results",
    icon: BookOpen,
    staff: "Enter grades and control when marksheets are published.",
    student: "Your published grades and classifications.",
  },
  accounts: {
    href: "/accounts",
    short: "Approvals",
    label: "Account approvals",
    icon: ShieldCheck,
    staff: "Verify and approve Staff and Registry Administrator sign-ups.",
    student: "",
  },
  profile: {
    href: "/profile",
    short: "Profile",
    label: "Profile",
    icon: UserRound,
    staff: "Update how you appear across the Registry.",
    student: "Update how you appear across the Registry.",
  },
} as const;

export type Section = keyof typeof sections;

/** Sections an account may open, in navigation order. */
export function availableSections(account: {
  role: AccountRole;
  approvedAt: Date | null;
  studentId: number | null;
}): Section[] {
  const staff: Section[] = [
    "overview",
    "students",
    "fees",
    "assessments",
    "results",
  ];
  if (canApproveRegistryAccounts(account)) staff.push("accounts");
  const available: Section[] = canManageRegistry(account)
    ? staff
    : account.studentId
      ? ["overview", "assessments", "results"]
      : ["overview"];
  return [...available, "profile"];
}
