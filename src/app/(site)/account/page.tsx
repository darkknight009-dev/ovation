import Link from "next/link";
import type { Metadata } from "next";
import { requirePageUser, hasPermission, organizerOrg } from "@/lib/auth/session";
import { cityName } from "@/lib/engine/catalog";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { IconArrowRight, IconAlert } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Your account" };

const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: "Traveller",
  ORGANIZER: "Event organizer",
  PARTNER: "Travel / hospitality partner",
  SUPPORT: "Customer support",
  OPS_ADMIN: "Platform operations admin",
  SUPER_ADMIN: "Platform super admin",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const sp = await searchParams;
  const user = await requirePageUser("/account");
  const org = organizerOrg(user);
  const admin = hasPermission(user, "events.publish");

  return (
    <section className="container-x py-12 lg:py-16">
      <p className="eyebrow text-signal">Account</p>
      <h1 className="display-section mt-3">
        Hello, <span className="serif-accent">{user.name.split(" ")[0]}.</span>
      </h1>

      {sp.denied ? (
        <div role="alert" className="mt-6 flex max-w-xl items-start gap-3 border border-warn/50 bg-warn/5 px-4 py-3 text-sm text-warn">
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0" />
          You do not have access to that page. It needs a different role.
        </div>
      ) : null}

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <div className="border border-ink/15 p-6 lg:col-span-2">
          <h2 className="eyebrow text-ink-60">Profile</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <div>
              <dt className="label">Name</dt>
              <dd className="text-sm">{user.name}</dd>
            </div>
            <div>
              <dt className="label">Email</dt>
              <dd className="text-sm">{user.email}</dd>
            </div>
            <div>
              <dt className="label">Home city</dt>
              <dd className="text-sm">{user.homeCity ? cityName(user.homeCity) : "Not set"}</dd>
            </div>
            <div>
              <dt className="label">Roles</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {user.roles.map((r) => (
                  <span key={r} className="badge badge-ink">
                    {ROLE_LABELS[r] ?? r}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
          <div className="mt-6 border-t border-ink/15 pt-5">
            <h3 className="label">Permissions</h3>
            <p className="text-xs leading-relaxed text-ink-60">
              {user.permissions.length > 0 ? user.permissions.join(" · ") : "No permissions assigned."}
            </p>
          </div>
        </div>

        <div className="border border-ink/15 p-6">
          <h2 className="eyebrow text-ink-60">Your workspace</h2>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link href="/trips" className="btn btn-ink btn-md justify-between">
              Saved trips <IconArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/events" className="btn btn-outline btn-md justify-between">
              Discover events <IconArrowRight className="h-4 w-4" />
            </Link>
            {org ? (
              <Link href="/organizer" className="btn btn-outline btn-md justify-between">
                Organizer portal — {org.name} <IconArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
            {admin ? (
              <Link href="/admin" className="btn btn-outline btn-md justify-between">
                Operations & admin <IconArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
            <SignOutButton className="btn btn-ghost btn-md justify-start px-0 text-left" />
          </div>
          {!org && !admin ? (
            <p className="mt-4 text-xs leading-relaxed text-ink-60">
              Run events or offer stays and experiences? An account can request organizer or partner access through the
              partner page.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
