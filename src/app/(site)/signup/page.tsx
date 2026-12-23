import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/SignupForm";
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
    <section className="container-x flex flex-col items-center py-12 lg:py-20">
      <SignupForm next={next} cities={cities} />
    </section>
  );
}
