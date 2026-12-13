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

const Page = () => {
  const { signIn, signInWithGoogle } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    void run("email", () => signIn(email, password));
  };

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl  p-8">
        <Image
          src="/survay-go.svg"
          alt="Auth page visual"
          height={100}
          width={100}
          className="object-contain object-bottom mx-auto "
        />
        <div className="mb-6 space-y-1 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-black">
            Welcome back
          </h1>
          <p className="text-sm text-muted-foreground">
            Continue with your Google account or email.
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
              <span className=" px-2 text-muted-foreground bg-white">or</span>
            </div>
          </div>

          <form className="space-y-3" onSubmit={onSubmit} noValidate>
            <AuthError message={error} />
            <label htmlFor="email" className="sr-only">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={authInputClass}
            />
            <label htmlFor="password" className="sr-only">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={authInputClass}
            />
            <button
              type="submit"
              disabled={pending !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {pending === "email" && (
                <Loader2 className="size-4 animate-spin" />
              )}
              Continue with email
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/auth/signup"
              className="font-medium text-black underline underline-offset-2 hover:opacity-80"
            >
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Page;
