import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/SignupForm";
import { AuthSplit } from "@/components/auth/AuthSplit";
import { getCurrentUser } from "@/lib/auth/session";
import { CITIES } from "@/lib/engine/catalog";

export const metadata: Metadata = { title: "Create account" };
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/trips";
  const user = await getCurrentUser();
  if (user) redirect(next);
  const cities = CITIES.map((c) => ({ slug: c.slug, name: c.name }));

  return (
    <AuthSplit
      image="/images/editorial-singer.jpg"
      imageAlt="Singer performing under red and blue stage light"
      kicker="Save plans and reminders"
      title={
        <>
          One account. <span className="serif-accent">Every journey.</span>
        </>
      }
      points={[
        "Free to create — planning stays open without it",
        "Your home city pre-fills every trip brief",
        "Saved itineraries work as an installable app",
      ]}
    >
      <SignupForm next={next} cities={cities} />
    </AuthSplit>
  );
}
