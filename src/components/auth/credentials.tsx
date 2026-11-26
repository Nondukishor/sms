"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  loginSchema,
  signupSchema,
  roleLabels,
  passwordHint,
} from "@/lib/auth/validation.mjs";
import Link from "next/link";
import { CircleAlert, GraduationCap } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  Input,
  NativeSelect,
  NativeSelectOption,
  Submit,
  textLink,
} from "@/components/registry/ui";
import { PasswordField } from "./password-field";

export function Credentials({
  signup = false,
  invite,
  error,
}: {
  signup?: boolean;
  invite?: string;
  error?: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signup ? signupSchema : loginSchema),
    defaultValues: invite ? { invite } : { role: "STAFF" as const },
  });

  return (
    <main className="grid min-h-dvh place-items-center bg-background bg-[radial-gradient(ellipse_at_top,var(--accent),transparent_60%)] p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-sidebar text-sidebar-primary shadow-sm [&_svg]:size-6">
            <GraduationCap aria-hidden="true" />
          </span>
          <span className="flex flex-col items-center gap-0.5 leading-tight">
            <span className="text-lg font-semibold tracking-tight">SMS</span>
            <span className="text-xs text-muted-foreground">
              Student Management System
            </span>
          </span>
        </div>
        <Card
          className="w-full shadow-lg shadow-primary/5 [--card-spacing:--spacing(6)]"
          aria-labelledby="auth-heading"
          role="region"
        >
          <CardHeader>
            <CardTitle>
              <h1
                id="auth-heading"
                className="text-xl font-semibold tracking-tight"
              >
                {signup ? "Create your account" : "Welcome back"}
              </h1>
            </CardTitle>
            <CardDescription>
              {!signup
                ? "Sign in to your Registry workspace."
                : invite
                  ? "Create your student account with the email address on your student record."
                  : "Staff and Registry Administrators can register here. Access starts after approval. Students need a sign-up link from Registry staff."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {error && (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <form
              method="post"
              action={signup ? "/api/auth/signup" : "/api/auth/login"}
              className="flex flex-col gap-4"
              noValidate
              onSubmit={(event) => {
                const form = event.currentTarget;
                void handleSubmit(() => form.submit())(event);
              }}
            >
              <Field label="Email address">
                <Input
                  type="email"
                  className="h-9"
                  {...register("email")}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "credential-email-error" : undefined
                  }
                  autoComplete="username"
                  maxLength={254}
                  required
                />
                {errors.email && (
                  <small
                    role="alert"
                    id="credential-email-error"
                    className="text-xs font-normal text-destructive"
                  >
                    {errors.email.message}
                  </small>
                )}
              </Field>
              {signup && invite && (
                <input type="hidden" {...register("invite")} />
              )}
              {signup && !invite && (
                <Field label="Account role">
                  <NativeSelect
                    {...register("role")}
                    aria-invalid={Boolean(errors.role)}
                    className="w-full"
                  >
                    {(["STAFF", "ADMIN"] as const).map((role) => (
                      <NativeSelectOption key={role} value={role}>
                        {roleLabels[role]}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  {errors.role && (
                    <small
                      role="alert"
                      className="text-xs font-normal text-destructive"
                    >
                      {errors.role.message}
                    </small>
                  )}
                </Field>
              )}
              <PasswordField
                label="Password"
                registration={register("password")}
                error={errors.password?.message}
                newPassword={signup}
                hint={signup ? passwordHint : undefined}
              />
              {signup && (
                <PasswordField
                  label="Confirm password"
                  registration={register("confirmation")}
                  error={errors.confirmation?.message}
                  newPassword
                />
              )}
              <Submit className="h-9 w-full">
                {signup ? "Create account" : "Sign in"}
              </Submit>
            </form>
          </CardContent>
          <CardFooter className="justify-center text-sm text-muted-foreground">
            <p>
              {signup ? "Already registered?" : "New to the Registry?"}{" "}
              <Link className={textLink} href={signup ? "/login" : "/signup"}>
                {signup ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
