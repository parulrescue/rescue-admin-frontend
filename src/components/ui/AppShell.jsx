import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, ChevronRight, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { cn } from "./cn";
import Avatar from "./Avatar";
import { Popover, usePopover } from "./popover";
import { usePersistentState } from "./hooks";

/** Longest nav path that matches the current URL wins (so /rescues/new ≠ /rescues). */
function findActive(groups, pathname) {
  let best = null;
  groups.forEach((g) =>
    g.items.forEach((item) => {
      const match = item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(item.to + "/");
      if (match && (!best || item.to.length > best.item.to.length)) best = { item, group: g };
    })
  );
  return best;
}

function NavLinkItem({ item, active, collapsed, onNavigate }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg text-sm font-medium transition-colors",
        collapsed ? "h-10 justify-center" : "px-3 py-2",
        active ? "bg-brand-600 text-white shadow-sm shadow-brand-900/40" : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
      )}
    >
      <Icon size={18} className={cn("shrink-0", active ? "text-white" : "text-slate-400 group-hover:text-white")} />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.badge}
    </Link>
  );
}

function SidebarContent({ Logo, brandName, brandTagline, groups, activeTo, collapsed, onNavigate, footer }) {
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-white/10", collapsed ? "justify-center px-2" : "px-5")}>
        <Logo className="h-10 w-10 shrink-0 rounded-lg bg-white ring-1 ring-white/10" />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-white">{brandName}</p>
            {brandTagline && <p className="truncate text-xs text-slate-400">{brandTagline}</p>}
          </div>
        )}
      </div>
      <nav className={cn("flex-1 space-y-6 overflow-y-auto py-5", collapsed ? "px-3" : "px-4")}>
        {groups.map((g, i) => (
          <div key={g.label || i}>
            {g.label &&
              (collapsed ? (
                i > 0 && <div className="mx-2 mb-3 border-t border-white/10" />
              ) : (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{g.label}</p>
              ))}
            <div className="space-y-0.5">
              {g.items.map((item) => (
                <NavLinkItem key={item.to} item={item} active={item.to === activeTo} collapsed={collapsed} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      {footer}
    </div>
  );
}

function UserMenu({ user, menuItems = [], onLogout }) {
  const pop = usePopover({ align: "end" });
  return (
    <>
      <button
        ref={pop.anchorRef}
        type="button"
        onClick={pop.toggle}
        aria-haspopup="menu"
        aria-expanded={pop.open}
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100 sm:rounded-xl sm:pr-3"
      >
        <Avatar src={user?.avatar} name={user?.name} size="sm" className="ring-0" />
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block max-w-[10rem] truncate text-sm font-semibold leading-tight text-slate-900">{user?.name}</span>
          {user?.subtitle && <span className="block max-w-[10rem] truncate text-xs capitalize text-slate-500">{user.subtitle}</span>}
        </span>
        <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
      </button>
      {pop.open && (
        <Popover pop={pop} role="menu" className="w-64">
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
            <Avatar src={user?.avatar} name={user?.name} size="md" className="ring-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
              {user?.email && <p className="truncate text-xs text-slate-500">{user.email}</p>}
            </div>
          </div>
          <div className="p-1.5">
            {menuItems.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.to}
                  to={m.to}
                  role="menuitem"
                  onClick={pop.close}
                  className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                >
                  {Icon && <Icon size={16} className="text-slate-400" />}
                  {m.label}
                </Link>
              );
            })}
            {menuItems.length > 0 && <div className="my-1.5 border-t border-slate-100" />}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                pop.close();
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-rose-600 hover:bg-rose-50"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </Popover>
      )}
    </>
  );
}

/**
 * Application frame: collapsible sidebar (desktop), slide-in drawer (mobile), sticky top bar with user menu.
 *
 * props:
 *  logo        Logo component (receives className)
 *  brandName / brandTagline
 *  navGroups   [{ label?, items: [{ to, label, icon, badge? }] }]
 *  user        { name, subtitle?, email?, avatar? }
 *  menuItems   [{ to, label, icon }] — extra links in the user dropdown
 *  headerActions  node shown left of the user menu (e.g. primary CTA)
 *  onLogout
 */
export default function AppShell({ logo: Logo, brandName, brandTagline, navGroups, user, menuItems, headerActions, onLogout, children }) {
  const location = useLocation();
  const [collapsed, setCollapsed] = usePersistentState("ui.sidebar-collapsed", false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = findActive(navGroups, location.pathname);

  useEffect(() => setMobileOpen(false), [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const shared = { Logo, brandName, brandTagline, groups: navGroups, activeTo: active?.item.to };

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50">
      {/* Desktop sidebar */}
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden bg-[#0f1e3d] transition-[width] duration-200 lg:block", collapsed ? "w-[4.5rem]" : "w-64")}>
        <SidebarContent
          {...shared}
          collapsed={collapsed}
          footer={
            <div className={cn("border-t border-white/10 p-3", collapsed && "flex justify-center")}>
              <button
                type="button"
                onClick={() => setCollapsed(!collapsed)}
                className={cn("flex items-center gap-3 rounded-lg text-sm font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white", collapsed ? "h-10 w-10 justify-center" : "w-full px-3 py-2")}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
                {!collapsed && "Collapse"}
              </button>
            </div>
          }
        />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] animate-fade-in" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-[#0f1e3d] shadow-2xl animate-slide-in-left">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
            <SidebarContent {...shared} collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-[4.5rem]" : "lg:pl-64")}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button type="button" onClick={() => setMobileOpen(true)} className="-ml-1.5 rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            {active?.group.label && (
              <>
                <span className="hidden text-slate-400 sm:inline">{active.group.label}</span>
                <ChevronRight size={14} className="hidden text-slate-300 sm:inline" />
              </>
            )}
            <span className="truncate font-semibold text-slate-900">{active?.item.label || brandName}</span>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {headerActions}
            <UserMenu user={user} menuItems={menuItems} onLogout={onLogout} />
          </div>
        </header>

        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
