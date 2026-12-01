import { Link } from "react-router-dom";
import { ArrowRight, ClipboardList, Dog, Lock, ShieldCheck, Users } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { Card, EmptyState, PageHeader } from "../components/ui";

const quickLinks = [
  { to: "/users", label: "User Management", permission: "user_view", desc: "View and manage users", icon: Users },
  { to: "/sub-admins", label: "Sub Admins", permission: "sub_admin_view", desc: "Manage sub-admin accounts", icon: ShieldCheck },
  { to: "/animals", label: "Animals", permission: "animal_view", desc: "Manage animal types", icon: Dog },
  { to: "/rescues", label: "Rescues", permission: "rescue_view", desc: "View rescue operations", icon: ClipboardList },
];

export default function Home() {
  const { admin, hasPermission } = useAuthStore();
  const available = quickLinks.filter((l) => hasPermission(l.permission));

  return (
    <div>
      <PageHeader title={`Welcome, ${admin?.full_name || "Admin"}`} description="Select a section to get started." />
      {available.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {available.map(({ to, label, desc, icon: Icon }) => (
            <Card key={to} as={Link} to={to} className="group flex items-start gap-4 p-5 transition-shadow hover:shadow-md">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{label}</h3>
                <p className="mt-0.5 text-sm text-slate-500">{desc}</p>
              </div>
              <ArrowRight size={18} className="mt-1 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" />
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState icon={Lock} title="No modules available" description="No modules are accessible with your current permissions. Contact your admin to get access." />
        </Card>
      )}
    </div>
  );
}
