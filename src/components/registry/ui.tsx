import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="registry-panel">
      <div className="panel-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty-state">{children}</p>;
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red" | "blue";
}) {
  return (
    <span className={cn("registry-badge", "badge-" + tone)}>{children}</span>
  );
}

export function Table({
  columns,
  children,
  label,
}: {
  columns: string[];
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table className="registry-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="registry-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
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

export function Submit({
  children,
  variant = "default",
  small = false,
}: {
  children: ReactNode;
  variant?: "default" | "outline";
  small?: boolean;
}) {
  return (
    <Button type="submit" variant={variant} size={small ? "sm" : "default"}>
      {children}
    </Button>
  );
}

export function ActionLink({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn("action-link", secondary && "action-secondary")}
    >
      {children}
    </Link>
  );
}
