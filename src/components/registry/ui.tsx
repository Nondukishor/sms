import Link from "next/link";
import {
  Suspense,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Inbox, type LucideIcon } from "lucide-react";
import { Badge as BadgePrimitive } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty as EmptyPrimitive,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@/components/ui/empty";
import {
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PageWindow } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { Pager } from "./pager";

export { Pager } from "./pager";
export { Submit } from "./submit";
export { TableCell, TableRow } from "@/components/ui/table";
export { Input } from "@/components/ui/input";
export {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

/** Inline link used inside tables and supporting copy. */
export const textLink =
  "inline-flex items-center gap-1.5 rounded-sm font-medium text-foreground underline decoration-foreground/25 underline-offset-4 outline-none transition-[text-decoration-color] hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-heading text-[1.75rem] leading-tight font-medium tracking-[-0.035em] text-balance sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  id,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <Card id={id} className="scroll-mt-6 gap-0 py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <CardTitle>
            <h2 className="font-semibold [overflow-wrap:anywhere]">{title}</h2>
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      {children}
    </Card>
  );
}

/** Padded region inside a Panel for forms and supporting copy. */
export function PanelBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 px-4 pb-4", className)}>
      {children}
    </div>
  );
}

export function Muted({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

export function Empty({
  children,
  icon: Icon = Inbox,
}: {
  children: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <EmptyPrimitive className="border-t border-solid py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
    </EmptyPrimitive>
  );
}

const tones = {
  neutral: "secondary",
  green: "success",
  amber: "warning",
  red: "destructive",
  blue: "info",
} as const;

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <BadgePrimitive variant={tones[tone]}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </BadgePrimitive>
  );
}

type Column = string | { label: string; numeric?: boolean; hidden?: boolean };

function column(value: Column) {
  return typeof value === "string"
    ? { label: value, numeric: false, hidden: !value }
    : value;
}

/**
 * Data table that becomes stacked cards when its container is narrow, labelling
 * each value with its column name. Pass `pagination` to add a page footer.
 */
export function Table({
  columns,
  children,
  label,
  pagination,
}: {
  columns: Column[];
  children: ReactNode;
  label: string;
  pagination?: PageWindow;
}) {
  // The responsive card layout reads column names from --col-N.
  const labels = Object.fromEntries(
    columns.flatMap((value, index) => {
      const { label, hidden } = column(value);
      return hidden ? [] : [["--col-" + (index + 1), JSON.stringify(label)]];
    }),
  ) as CSSProperties;
  return (
    <>
      <div
        className="@container/table overflow-x-auto border-t outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        tabIndex={0}
        role="region"
        aria-label={label}
      >
        <table
          data-slot="table"
          style={labels}
          className="responsive-table w-full caption-bottom text-sm [&_td]:py-3 [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4"
        >
          <TableHeader className="bg-muted/60">
            <TableRow className="hover:bg-transparent">
              {columns.map((value, index) => {
                const { label, numeric, hidden } = column(value);
                return (
                  <TableHead
                    key={label || index}
                    scope="col"
                    className={cn(
                      "h-9 text-xs text-muted-foreground",
                      numeric && "text-right",
                    )}
                  >
                    {hidden ? <span className="sr-only">Actions</span> : label}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </table>
      </div>
      {pagination && (
        <Suspense>
          <Pager window={pagination} label={label} />
        </Suspense>
      )}
    </>
  );
}

/** Two-line cell: a primary label with a muted secondary line. */
export function Identity({
  primary,
  secondary,
}: {
  primary: ReactNode;
  secondary?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-medium">{primary}</span>
      {secondary && (
        <span className="text-xs text-muted-foreground">{secondary}</span>
      )}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-w-0 flex-col gap-1.5 text-sm font-medium",
        className,
      )}
    >
      <span>{label}</span>
      {children}
      {hint && (
        <small className="text-xs font-normal text-muted-foreground">
          {hint}
        </small>
      )}
    </label>
  );
}

export function Form({
  action,
  children,
  upload = false,
  className,
}: {
  action: string;
  children: ReactNode;
  upload?: boolean;
  className?: string;
}) {
  return (
    <form
      action={"/api/registry/" + action}
      method="post"
      encType={upload ? "multipart/form-data" : undefined}
      className={className}
    >
      {children}
    </form>
  );
}

export function ActionLink({
  href,
  children,
  secondary = false,
  ...props
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
} & Omit<ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={buttonVariants({ variant: secondary ? "outline" : "default" })}
      {...props}
    >
      {children}
    </Link>
  );
}
