import { redirect } from "next/navigation";
import { getCurrentUser, organizerOrg } from "@/lib/auth/session";
import { PortalShell } from "@/components/portal/PortalShell";

const NAV = [
  { href: "/organizer", label: "My events" },
  { href: "/organizer/events/new", label: "New event" },
];

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Forganizer");
  const org = organizerOrg(user);
  if (!org) redirect("/account?denied=1");
  return (
    <PortalShell portal={`Organizer · ${org.name}`} nav={NAV} user={{ name: user.name, email: user.email }}>
      {children}
    </PortalShell>
  );
}
