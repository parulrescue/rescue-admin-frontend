import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { CalendarClock, ClipboardList, PawPrint, TrendingDown, TrendingUp, Users, Wallet } from "lucide-react";
import { getDashboardStats } from "../api/dashboard";
import { useAuthStore } from "../store/authStore";
import { Button, Card, CardHeader, EmptyState, LoadingState, PageHeader, StatCard } from "../components/ui";
import { RescueStatusBadge } from "../components/RescueStatus";
import { formatCurrency, formatDate } from "../lib/format";

export default function Dashboard() {
  const admin = useAuthStore((s) => s.admin);
  const isAdmin = admin?.role === "admin";
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: getDashboardStats });
  const stats = data?.data?.data || {};
  const recentRescues = stats.recent_rescues || [];
  const recentLedger = stats.recent_ledger || [];

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back, ${admin?.full_name || "Admin"}`} description="Here's what's happening on your animal rescue platform today." className="mb-0" />

      <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isAdmin ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
        <StatCard label="Total users" value={stats.total_users ?? "—"} icon={Users} tone="info" to="/users" hint="Registered rescuers" loading={isLoading} />
        <StatCard label="Total rescues" value={stats.total_rescues ?? "—"} icon={ClipboardList} tone="brand" to="/rescues" hint="All time" loading={isLoading} />
        <StatCard label="Today's rescues" value={stats.today_rescues ?? "—"} icon={CalendarClock} tone="warning" hint="Reported today" loading={isLoading} />
        {isAdmin && (
          <StatCard
            label="Net balance"
            value={stats.net_balance != null ? formatCurrency(stats.net_balance) : "—"}
            icon={Wallet}
            variant="highlight"
            to="/ledger"
            hint="Credits minus debits"
            loading={isLoading}
          />
        )}
      </div>

      <div className={`grid grid-cols-1 gap-6 ${isAdmin ? "lg:grid-cols-2" : ""}`}>
        <Card>
          <CardHeader title="Recent rescues" description="Latest reported cases" actions={<Button as={Link} to="/rescues" variant="ghost" size="sm">View all</Button>} />
          {isLoading ? (
            <LoadingState />
          ) : recentRescues.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No rescues yet" description="New rescues will show up here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentRescues.map((r) => (
                <li key={r.id}>
                  <Link to={`/rescues/${r.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <PawPrint size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {r.animal_type} <span className="font-normal text-slate-400">#{r.id}</span>
                      </p>
                      <p className="text-xs text-slate-500">{formatDate(r.rescue_date)}</p>
                    </div>
                    <RescueStatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {isAdmin && (
          <Card>
            <CardHeader title="Recent transactions" description="Latest ledger entries" actions={<Button as={Link} to="/ledger" variant="ghost" size="sm">View all</Button>} />
            {isLoading ? (
              <LoadingState />
            ) : recentLedger.length === 0 ? (
              <EmptyState icon={Wallet} title="No transactions yet" description="Ledger entries will show up here." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentLedger.map((l) => {
                  const credit = l.type === "credit";
                  return (
                    <li key={l.id} className="flex items-center gap-3 px-5 py-3">
                      <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${credit ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                        {credit ? <TrendingUp size={17} /> : <TrendingDown size={17} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{l.category?.name || "Uncategorized"}</p>
                        <p className="truncate text-xs text-slate-500">{l.description || formatDate(l.entry_date || l.createdAt)}</p>
                      </div>
                      <span className={`text-sm font-semibold tabular-nums ${credit ? "text-emerald-600" : "text-rose-600"}`}>
                        {credit ? "+" : "−"}
                        {formatCurrency(l.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
