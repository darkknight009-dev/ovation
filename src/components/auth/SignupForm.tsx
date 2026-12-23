"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

export function SignupForm({ next, cities }: { next: string; cities: Array<{ slug: string; name: string }> }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [homeCity, setHomeCity] = useState("chandigarh");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, homeCity }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create the account.");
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
    <form onSubmit={onSubmit} className="w-full max-w-md border border-ink/15 p-6 sm:p-8" noValidate>
      <p className="eyebrow text-signal">Save plans and reminders</p>
      <h1 className="display-title mt-2">Create account</h1>
      <p className="mt-2 text-sm text-ink-60">Planning is free without an account. An account saves your trips.</p>
      {error ? (
        <div role="alert" className="mt-4 border border-err/40 bg-err/5 px-3 py-2 text-sm text-err">
          {error}
        </div>
      ) : null}
      <div className="mt-6 grid gap-4">
        <div>
          <label htmlFor="su-name" className="label">
            Name
          </label>
          <input
            id="su-name"
            autoComplete="name"
            required
            minLength={2}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="su-email" className="label">
            Email
          </label>
          <input
            id="su-email"
            type="email"
            autoComplete="email"
            required
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="su-password" className="label">
            Password
          </label>
          <input
            id="su-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="field-hint">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="su-city" className="label">
            Home city (used as your default starting point)
          </label>
          <select id="su-city" className="select" value={homeCity} onChange={(e) => setHomeCity(e.target.value)}>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button type="submit" disabled={loading} className="btn btn-primary btn-lg mt-6 w-full">
        {loading ? "Creating account…" : "Create account"}
      </button>
      <p className="mt-4 text-center text-sm text-ink-60">
        Already have one?{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link-editorial font-medium text-ink">
          Sign in
        </Link>
      </p>
    </form>
  );
}
