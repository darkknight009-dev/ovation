import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin } from "@/lib/auth/session";
import { PortalShell } from "@/components/portal/PortalShell";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/events/new", label: "New event" },
  { href: "/admin/analytics", label: "Analytics" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fadmin");
  // The operations portal belongs to OPS_ADMIN and SUPER_ADMIN only.
  // Other roles (organizer, support, partner, customer) are sent back to their account.
  if (!isAdmin(user)) redirect("/account?denied=1");
  return (
    <PortalShell portal="Operations & admin" nav={NAV} user={{ name: user.name, email: user.email }}>
      {children}
    </PortalShell>
  );
}
