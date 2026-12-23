"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

const DEMO_ACCOUNTS = [
  { email: "traveller@demo.test", label: "Traveller" },
  { email: "organizer@demo.test", label: "Organizer" },
  { email: "ops@demo.test", label: "Ops admin" },
  { email: "admin@demo.test", label: "Super admin" },
];

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign in.");
        return;
      }
      router.push(next || "/trips");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <form onSubmit={onSubmit} className="border border-ink/15 p-6 sm:p-8" noValidate>
        <p className="eyebrow text-signal">Welcome back</p>
        <h1 className="display-title mt-2">Sign in</h1>
        {error ? (
          <div role="alert" className="mt-4 border border-err/40 bg-err/5 px-3 py-2 text-sm text-err">
            {error}
          </div>
        ) : null}
        <div className="mt-6 space-y-4" style={{ display: "grid", gap: 0 }}>
          <div>
            <label htmlFor="login-email" className="label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="login-password" className="label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary btn-lg mt-6 w-full">
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-4 text-center text-sm text-ink-60">
          New here?{" "}
          <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link-editorial font-medium text-ink">
            Create an account
          </Link>
        </p>
      </form>

      <div className="mt-4 border border-dashed border-ink/25 p-4">
        <p className="eyebrow text-ink-60">Demo accounts · development only</p>
        <p className="mt-1 text-xs text-ink-60">
          Password for all demo accounts: <code className="tnum font-semibold text-ink">demo1234</code>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword("demo1234");
              }}
              className="btn btn-outline btn-sm"
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
