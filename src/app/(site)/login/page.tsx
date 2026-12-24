import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthSplit } from "@/components/auth/AuthSplit";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };

function safeNext(next: string | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/trips";
  return next;
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await getCurrentUser();
  if (user) redirect(next);

  return (
    <AuthSplit
      image="/images/wide-gold.jpg"
      imageAlt="Crowd with hands raised under golden stage lights"
      kicker="Welcome back"
      title={
        <>
          Your trips are <span className="serif-accent">waiting.</span>
        </>
      }
      points={[
        "Every saved plan keeps its full cost breakdown",
        "Swap travel, stay or tickets and re-price instantly",
        "Open your itinerary offline on the way there",
      ]}
    >
      <LoginForm next={next} />
    </AuthSplit>
  );
}
