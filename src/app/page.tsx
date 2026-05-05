import { redirect } from "next/navigation";
import { getCurrentUser, redirectForRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) redirect("/login");

  redirect(redirectForRole(user.role));
}
