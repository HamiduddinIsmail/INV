"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useTenant } from "@/hooks/useTenant";
import {
  LayoutDashboard,
  Users,
  Package,
  Truck,
  Warehouse,
  Inbox,
  Send,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

// Section labels for each group
const sectionLabels: Record<string, string> = {
  primary: "Overview",
  operations: "Operations",
  master: "Master Data",
  management: "Management",
  reports: "Reports",
};

// Menu organized by workflow and importance
const tenantNav = [
  // Primary: Overview
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "primary" },
  // Operations: Daily workflow (in order of goods flow)
  { href: "/receiving", label: "Receiving", icon: Inbox, group: "operations" },
  { href: "/dispatch", label: "Dispatch", icon: Send, group: "operations" },
  // Master Data: Setup and configuration
  { href: "/products", label: "Products", icon: Package, group: "master" },
  { href: "/suppliers", label: "Suppliers", icon: Truck, group: "master" },
  { href: "/locations", label: "Location", icon: Warehouse, group: "master" },
  // Management: Admin only
  { href: "/users", label: "Users", icon: Users, group: "management", adminOnly: true },
  // Reports: Analytics and insights
  { href: "/reports", label: "Reports", icon: FileText, group: "reports" },
];

export const AppShell = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const { tenant } = useTenant();
  const [isCollapsed, setIsCollapsed] = useState(true);

  // Load sidebar state from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("sidebarCollapsed");
    if (saved !== null) {
      setIsCollapsed(saved === "true");
    }
  }, []);

  // Save sidebar state to localStorage
  const toggleSidebar = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem("sidebarCollapsed", String(newState));
  };

  const navItems = useMemo(() => {
    const filtered = tenantNav.filter((item) => {
      // Filter out admin-only items if user is not admin
      if (item.adminOnly && tenant?.role !== "admin") {
        return false;
      }
      return true;
    });
    // Remove any duplicates by href (safety check)
    const seen = new Set<string>();
    return filtered.filter((item) => {
      if (seen.has(item.href)) {
        return false;
      }
      seen.add(item.href);
      return true;
    });
  }, [tenant]);

  // Group nav items by section (maintain order)
  const groupedNavItems = useMemo(() => {
    const groupOrder = ["primary", "operations", "master", "management", "reports"];
    const groups: Record<string, typeof navItems> = {};
    
    navItems.forEach((item) => {
      if (!groups[item.group]) {
        groups[item.group] = [];
      }
      groups[item.group].push(item);
    });
    
    // Return groups in the correct order
    const orderedGroups: Record<string, typeof navItems> = {};
    groupOrder.forEach((key) => {
      if (groups[key] && groups[key].length > 0) {
        orderedGroups[key] = groups[key];
      }
    });
    
    return orderedGroups;
  }, [navItems]);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside
        className={cn(
          "hidden flex-col border-r border-white/10 bg-gradient-to-b from-slate-950 to-slate-900/95 transition-all duration-300 md:flex",
          isCollapsed ? "w-16 p-3" : "w-56 p-4",
        )}
      >
        <div className={cn("mb-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur", isCollapsed ? "p-2.5" : "p-4")}>
          {!isCollapsed && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Petronas</p>
              <p className="mt-1.5 text-xl font-semibold text-white">Inventory IMS</p>
            </>
          )}
          {isCollapsed && (
            <div className="flex items-center justify-center">
              <p className="text-base font-semibold text-white">IMS</p>
            </div>
          )}
        </div>

        <button
          onClick={toggleSidebar}
          className="mb-3 flex items-center justify-center rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <nav className="flex-1 space-y-4 text-sm text-slate-400">
          {Object.entries(groupedNavItems).map(([groupKey, items]) => {
            const sectionLabel = sectionLabels[groupKey];
            return (
              <div key={groupKey} className="space-y-0.5">
                {!isCollapsed && sectionLabel && (
                  <div className="px-3 py-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {sectionLabel}
                    </p>
                  </div>
                )}
                {items.map((item) => {
                  const active = pathname?.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center rounded-lg transition",
                        isCollapsed ? "justify-center px-2 py-2" : "px-3 py-2",
                        active ? "bg-white/15 text-white shadow-sm" : "hover:bg-white/5",
                      )}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <Icon className={cn("flex-shrink-0", isCollapsed ? "h-4 w-4" : "mr-2.5 h-4 w-4")} />
                      {!isCollapsed && <span className="text-sm">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
        {!isCollapsed && (
          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-300">
            <div className="mb-3">
              <p className="text-xs uppercase tracking-wide text-slate-400">Signed in</p>
              <p className="text-sm font-medium text-white">{tenant?.role ?? "staff"}</p>
            </div>
            <Button variant="ghost" className="w-full justify-between text-slate-200" onClick={handleLogout} isLoading={loggingOut}>
              Sign out
              <span aria-hidden>↗</span>
            </Button>
          </div>
        )}
        {isCollapsed && (
          <div className="mt-auto flex items-center justify-center">
            <Button
              variant="ghost"
              size="sm"
              className="text-slate-200"
              onClick={handleLogout}
              isLoading={loggingOut}
              title="Sign out"
            >
              <span aria-hidden>↗</span>
            </Button>
          </div>
        )}
      </aside>
      <main className="flex-1 bg-gradient-to-br from-slate-50 via-white to-slate-100 p-4 md:p-10">
        <div className="w-full space-y-8 pr-4 md:pr-0">{children}</div>
      </main>
    </div>
  );
};


