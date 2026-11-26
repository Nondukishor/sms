"use client";

import { useEffect, useRef, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { textLink } from "./ui";

const typingDelay = 300;

/**
 * GET filter form that updates the URL as its fields change: selects apply at
 * once, text waits for a short pause in typing. Leaving the page parameter out
 * of the query sends every new filter back to page one. Without JavaScript,
 * pressing Enter still submits it as a plain GET form.
 */
export function LiveFilter({
  children,
  active,
  className,
}: {
  children: ReactNode;
  active: boolean;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();

  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = () => {
    clearTimeout(timer.current);
    if (!form.current) return;
    const query = new URLSearchParams();
    for (const [key, value] of new FormData(form.current)) {
      const text = String(value).trim();
      if (text) query.set(key, text);
    }
    const search = query.toString();
    startTransition(() => {
      router.replace(pathname + (search ? "?" + search : ""), {
        scroll: false,
      });
    });
  };

  return (
    <form
      ref={form}
      method="get"
      action={pathname}
      role="search"
      aria-busy={pending}
      className={cn("flex flex-wrap items-center gap-2", className)}
      onSubmit={(event) => {
        event.preventDefault();
        apply();
      }}
      onChange={(event) => {
        clearTimeout(timer.current);
        if (event.target instanceof HTMLSelectElement) apply();
        else timer.current = setTimeout(apply, typingDelay);
      }}
    >
      {children}
      {active && (
        <button
          type="button"
          className={cn(textLink, "min-h-10 px-1")}
          onClick={() => {
            // Reset would restore the server's current filters, so empty each
            // field instead.
            for (const field of form.current?.elements ?? []) {
              if (
                field instanceof HTMLInputElement ||
                field instanceof HTMLSelectElement
              )
                field.value = "";
            }
            apply();
          }}
        >
          Clear
        </button>
      )}
      <Spinner
        aria-hidden="true"
        className={cn(
          "text-muted-foreground transition-opacity",
          pending ? "opacity-100" : "opacity-0",
        )}
      />
    </form>
  );
}
