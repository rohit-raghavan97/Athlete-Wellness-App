import { Activity } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser, redirectForRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(redirectForRole(user.role));

  return (
    <main className="flex min-h-screen items-center justify-center bg-panel px-4 py-8">
      <section className="w-full max-w-md rounded-lg border border-line bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-white">
            <Activity size={24} aria-hidden />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-ink">Athlete Wellness</h1>
            <p className="text-sm text-muted">Sign in to continue</p>
          </div>
        </div>
        <LoginForm />
        <div className="mt-6 rounded-lg bg-panel p-3 text-sm text-muted">
          <p className="font-medium text-ink">Demo accounts</p>
          <p>Admin: admin@example.com</p>
          <p>Coach: coach@example.com</p>
          <p>Athlete: ava.runner@example.com</p>
          <p>Password: password123</p>
        </div>
      </section>
    </main>
  );
}
