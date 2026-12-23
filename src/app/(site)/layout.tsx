import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { getCurrentUser } from "@/lib/auth/session";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollProgress />
      <div
        aria-hidden="true"
        className="grain no-print pointer-events-none fixed inset-0 z-[65] opacity-[0.045] mix-blend-multiply"
      />
      <SiteHeader user={user ? { name: user.name } : null} />
      <main className="flex-1 pb-24 lg:pb-0">{children}</main>
      <SiteFooter />
      <MobileTabBar signedIn={!!user} />
    </div>
  );
}
