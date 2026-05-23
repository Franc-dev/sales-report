"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, ClipboardList, GitBranch, Settings, LogOut, FileDown, Upload, Handshake, DollarSign, MapPin } from "lucide-react";
import { CurrencySelect } from "@/components/ui/currency-select";

interface AdminSidebarProps {
  user: { name: string; email: string };
}

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Salespeople", icon: Users },
  { href: "/admin/partners", label: "Partners", icon: Handshake },
  { href: "/admin/entries", label: "Daily Entries", icon: ClipboardList },
  { href: "/admin/pipeline", label: "Pipeline", icon: GitBranch },
  { href: "/admin/upload", label: "Import", icon: Upload },
  { href: "/admin/reports", label: "Reports", icon: FileDown },
  { href: "/admin/exchange-rates", label: "FX Rates", icon: DollarSign },
  { href: "/admin/live-map", label: "Live Map", icon: MapPin },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminSidebar({ user }: AdminSidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navContent = (
    <>
      <nav className="flex-1 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 h-10 px-4 text-sm font-medium transition-colors duration-150",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground hover:bg-muted"
              )}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <CurrencySelect />
      <div className="px-4 py-4 border-t border-sidebar-border">
        <p className="text-xs font-medium text-sidebar-foreground truncate">{user.name}</p>
        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        <form action="/logout" method="POST" className="mt-3">
          <button
            type="submit"
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden md:flex fixed left-0 top-0 w-60 h-screen bg-sidebar border-r border-sidebar-border flex-col z-30">
        <div className="px-4 py-5 border-b border-sidebar-border">
          <p className="text-sm font-bold text-sidebar-foreground">Mitsumi Sales</p>
          <p className="text-xs text-muted-foreground mt-0.5">Admin</p>
        </div>
        {navContent}
      </aside>

      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-sidebar border-b border-sidebar-border flex items-center justify-between px-4 h-12">
        <p className="text-sm font-bold text-sidebar-foreground truncate">Mitsumi Sales · Admin</p>
        <button
          onClick={() => setOpen(!open)}
          className="p-2 text-sidebar-foreground hover:bg-muted rounded"
          aria-label="Toggle menu"
        >
          <div className="space-y-1">
            <span className="block w-5 h-0.5 bg-current" />
            <span className="block w-5 h-0.5 bg-current" />
            <span className="block w-5 h-0.5 bg-current" />
          </div>
        </button>
      </div>

      {open && (
        <>
          <div className="md:hidden fixed inset-0 bg-black/20 z-40" onClick={() => setOpen(false)} />
          <aside className="md:hidden fixed top-12 left-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border z-50 flex-col">
            {navContent}
          </aside>
        </>
      )}
    </>
  );
}
