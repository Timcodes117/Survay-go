"use client";

import { Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import {
  AuthError,
  authInputClass,
  GoogleButton,
  nextFromLocation,
} from "@/components/auth/google-button";
import { useAuth } from "@/contexts/auth";
import { errorMessage } from "@/lib/services";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Fields = "fullName" | "email" | "password" | "confirmPassword" | "terms";

const Page = () => {
  const { signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [values, setValues] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<Fields, string>>
  >({});
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const errors: Partial<Record<Fields, string>> = {};
    if (!values.fullName.trim()) errors.fullName = "Enter your name.";
    if (!EMAIL_RE.test(values.email.trim()))
      errors.email = "Enter a valid email address.";
    if (values.password.length < 8)
      errors.password = "Use at least 8 characters.";
    if (values.confirmPassword !== values.password)
      errors.confirmPassword = "Passwords don't match.";
    if (!values.terms) errors.terms = "Please accept the terms to continue.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const run = async (
    kind: "email" | "google",
    action: () => Promise<unknown>,
  ) => {
    setError(null);
    setPending(kind);
    try {
      await action();
      router.replace(nextFromLocation());
    } catch (err) {
      setError(errorMessage(err));
      setPending(null);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    void run("email", () =>
      signUp({
        name: values.fullName,
        email: values.email,
        password: values.password,
      }),
    );
  };

  const fieldError = (key: Fields) =>
    fieldErrors[key] ? (
      <p id={`${key}-error`} className="px-1 text-xs text-red-600">
        {fieldErrors[key]}
      </p>
    ) : null;

  const errorProps = (key: Fields) => ({
    "aria-invalid": fieldErrors[key] ? true : undefined,
    "aria-describedby": fieldErrors[key] ? `${key}-error` : undefined,
  });

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl p-8">
        <Image
          src="/survay-go.svg"
          alt="Survay Go"
          height={100}
          width={100}
          className="mx-auto object-contain object-bottom"
        />
        <div className="mb-6 space-y-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-black">
            Create your account
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign up with Google or use your email and a password.
          </p>
        </div>

        <div className="space-y-4">
          <GoogleButton
            onClick={() => run("google", signInWithGoogle)}
            loading={pending === "google"}
            disabled={pending !== null}
          />

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <form className="space-y-3" onSubmit={onSubmit} noValidate>
            <AuthError message={error} />
            <label htmlFor="fullName" className="sr-only">
              Full name
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Full name"
              value={values.fullName}
              onChange={(e) => set("fullName", e.target.value)}
              className={authInputClass}
              {...errorProps("fullName")}
            />
            {fieldError("fullName")}
            <label htmlFor="email" className="sr-only">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Email"
              value={values.email}
              onChange={(e) => set("email", e.target.value)}
              className={authInputClass}
              {...errorProps("email")}
            />
            {fieldError("email")}
            <label htmlFor="password" className="sr-only">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Password (min. 8 characters)"
              minLength={8}
              value={values.password}
              onChange={(e) => set("password", e.target.value)}
              className={authInputClass}
              {...errorProps("password")}
            />
            {fieldError("password")}
            <label htmlFor="confirmPassword" className="sr-only">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Confirm password"
              minLength={8}
              value={values.confirmPassword}
              onChange={(e) => set("confirmPassword", e.target.value)}
              className={authInputClass}
              {...errorProps("confirmPassword")}
            />
            {fieldError("confirmPassword")}

            <label className="flex cursor-pointer items-start gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                name="terms"
                checked={values.terms}
                onChange={(e) => set("terms", e.target.checked)}
                className="mt-1 size-4 shrink-0 rounded border-gray-300 text-black focus:ring-primary/20"
                {...errorProps("terms")}
              />
              <span>
                I agree to the{" "}
                <Link
                  href="/terms"
                  className="text-black underline underline-offset-2 hover:opacity-80"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="text-black underline underline-offset-2 hover:opacity-80"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {fieldError("terms")}

            <button
              type="submit"
              disabled={pending !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {pending === "email" && (
                <Loader2 className="size-4 animate-spin" />
              )}
              Create account
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/auth/login"
              className="font-medium text-black underline underline-offset-2 hover:opacity-80"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Page;
