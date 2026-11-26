"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordField({
  label,
  registration,
  error,
  newPassword = false,
  hint,
}: {
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  newPassword?: boolean;
  hint?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          {...registration}
          autoComplete={newPassword ? "new-password" : "current-password"}
          minLength={newPassword ? 6 : undefined}
          maxLength={128}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? id + "-error" : hint ? id + "-hint" : undefined
          }
          className="h-9 pr-10"
          required
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-1 right-1 text-muted-foreground"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-controls={id}
          onClick={() => setVisible(!visible)}
        >
          <Icon aria-hidden="true" />
        </Button>
      </div>
      {error && (
        <small
          id={id + "-error"}
          role="alert"
          className="text-xs text-destructive"
        >
          {error}
        </small>
      )}
      {hint && (
        <small id={id + "-hint"} className="text-xs text-muted-foreground">
          {hint}
        </small>
      )}
    </div>
  );
}
