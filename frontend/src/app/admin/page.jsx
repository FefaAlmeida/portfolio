import AdminPanel from "@/components/admin/panel";
import { configuredContact } from "@/lib/contact";

export default function AdminPage() {
  return (
    <AdminPanel
      publicUrl={process.env.PUBLIC_URL || "/"}
      contactDefaults={configuredContact()}
    />
  );
}
