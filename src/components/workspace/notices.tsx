"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** Result messages that form handlers pass back in the redirect URL. */
export function Notices() {
  const params = useSearchParams();
  const error = params.get("error")?.slice(0, 250);
  const message = params.get("message")?.slice(0, 250);
  return (
    <>
      {error && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {message && (
        <Alert variant="success" role="status">
          <CircleCheck aria-hidden="true" />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
