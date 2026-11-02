import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import AdminDashboard from "../dashboard";

export const instant = false;

export default async function TasksPage() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
  return <AdminDashboard section="tasks" />;
}
