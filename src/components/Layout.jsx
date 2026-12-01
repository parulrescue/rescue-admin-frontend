import { Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { logout as logoutApi } from "../api/auth";
import Logo from "./Logo";
import { AppShell } from "./ui";
import { LayoutDashboard, Home, Users, ShieldCheck, ClipboardList, BookOpen, Dog, MapPin, Tags, Settings } from "lucide-react";

const allNavGroups = [
  {
    label: "Overview",
    items: [{ to: "/", label: "Dashboard", altLabel: "Home", icon: LayoutDashboard, altIcon: Home, permission: "dashboard_view", alwaysShow: true }],
  },
  {
    label: "Operations",
    items: [
      { to: "/rescues", label: "Rescues", icon: ClipboardList, permission: "rescue_view" },
      { to: "/animals", label: "Animals", icon: Dog, permission: "animal_view" },
      { to: "/to-addresses", label: "To Addresses", icon: MapPin, permission: "rescue_view" },
    ],
  },
  {
    label: "Finance",
    items: [
      { to: "/ledger", label: "Admin Ledger", icon: BookOpen, permission: "ledger_view" },
      { to: "/ledger-categories", label: "Ledger Categories", icon: Tags, permission: "ledger_view" },
    ],
  },
  {
    label: "Administration",
    items: [
      { to: "/users", label: "Users", icon: Users, permission: "user_view" },
      { to: "/sub-admins", label: "Sub Admins", icon: ShieldCheck, permission: "sub_admin_view" },
      { to: "/settings", label: "Settings", icon: Settings, permission: "__admin_only__" },
    ],
  },
];

export default function Layout() {
  const navigate = useNavigate();
  const { admin, logout, permissions } = useAuthStore();
  const isAdmin = admin?.role === "admin";
  const hasDashboard = isAdmin || permissions.includes("dashboard_view");

  const canSee = (item) => {
    if (item.alwaysShow) return true;
    if (!item.permission) return true;
    if (item.permission === "__admin_only__") return isAdmin;
    if (isAdmin) return true;
    return permissions.includes(item.permission);
  };

  const navGroups = allNavGroups
    .map((g) => ({
      ...g,
      items: g.items
        .filter(canSee)
        .map((item) => (item.alwaysShow && !hasDashboard ? { ...item, label: item.altLabel || item.label, icon: item.altIcon || item.icon } : item)),
    }))
    .filter((g) => g.items.length > 0);

  const handleLogout = async () => {
    try {
      await logoutApi();
    } catch {
      /* ignore */
    }
    logout();
    navigate("/login");
  };

  return (
    <AppShell
      logo={Logo}
      brandName="Rescue Admin"
      brandTagline="Control panel"
      navGroups={navGroups}
      user={{ name: admin?.full_name || "Admin", subtitle: admin?.role?.replace(/_/g, " ") || "Admin", email: admin?.email }}
      onLogout={handleLogout}
    >
      <Outlet />
    </AppShell>
  );
}
