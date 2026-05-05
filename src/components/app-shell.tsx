import { Activity, LogOut } from "lucide-react";
import { User } from "@prisma/client";
import { logoutAction } from "@/lib/actions";
import { USER_ROLES } from "@/lib/wellness";
import Link from "next/link";

type AppShellProps = {
  user: Pick<User, "name" | "role">;
  children: React.ReactNode;
};

export function AppShell({ user, children }: AppShellProps) {
  const nav =
    user.role === USER_ROLES.ADMIN
      ? [
          { href: "/admin/dashboard", label: "Admin" },
          { href: "/coach/dashboard", label: "Home" },
          { href: "/coach/packages", label: "Packages" },
          { href: "/coach/team", label: "Clients" },
          { href: "/profile", label: "Profile" }
        ]
      : user.role === USER_ROLES.COACH
        ? [
            { href: "/coach/dashboard", label: "Home" },
            { href: "/coach/packages", label: "Packages" },
            { href: "/coach/team", label: "Clients" },
            { href: "/profile", label: "Profile" }
          ]
        : [
            { href: "/athlete/dashboard", label: "Home" },
            { href: "/athlete/wellness/new", label: "Check-in" },
            { href: "/athlete/payments", label: "Payments" },
            { href: "/profile", label: "Profile" }
          ];

  return (
    <div className="min-h-screen bg-panel text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white">
              <Activity size={22} aria-hidden />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-brand">Wellness Monitor</p>
              <p className="text-xs text-muted">{user.role.toLowerCase()} workspace</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">{user.name}</span>
            <form action={logoutAction}>
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-muted transition hover:border-brand hover:text-brand"
                title="Sign out"
                type="submit"
              >
                <LogOut size={18} aria-hidden />
              </button>
            </form>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 px-4 pb-3">
          {nav.map((item) => (
            <Link className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-panel hover:text-brand" href={item.href} key={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
