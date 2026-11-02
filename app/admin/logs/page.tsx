import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import AdminActivityLogs from "./activity-logs";

export const instant = false;


export default async function LogsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }

  return <AdminActivityLogs />;
}
