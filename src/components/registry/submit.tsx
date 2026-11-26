"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

/**
 * Submit button for plain HTML forms. Disables itself while the browser
 * navigates to the response so a slow request is not submitted twice.
 */
export function Submit({
  children,
  variant = "default",
  small = false,
  className,
}: {
  children: ReactNode;
  variant?: "default" | "outline" | "secondary";
  small?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const button = ref.current;
    const form = button?.form;
    if (!button || !form) return;
    const start = (event: SubmitEvent) => {
      if (event.submitter !== button) return;
      // Client-side validation may cancel the submission after this listener.
      setTimeout(() => {
        if (!event.defaultPrevented) setPending(true);
      });
    };
    const reset = () => setPending(false);
    form.addEventListener("submit", start);
    window.addEventListener("pageshow", reset);
    return () => {
      form.removeEventListener("submit", start);
      window.removeEventListener("pageshow", reset);
    };
  }, []);

  return (
    <Button
      ref={ref}
      type="submit"
      variant={variant}
      size={small ? "sm" : "default"}
      className={className}
      disabled={pending}
      aria-busy={pending || undefined}
    >
      {pending && <Spinner data-icon="inline-start" aria-hidden="true" />}
      {children}
    </Button>
  );
}
