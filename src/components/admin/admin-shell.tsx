"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ExternalLink,
  Menu,
  Package,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/use-auth-store";

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, fetchCurrentUser } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetchCurrentUser().catch(() => null);
  }, [fetchCurrentUser]);

  const navItems = [
    {
      href: "/admin/orders",
      label: "Quản lý đơn hàng",
      icon: Package,
      active: pathname?.startsWith("/admin/orders") ?? false,
    },
    {
      href: "/admin/orders?tab=issues",
      label: "Đối soát SePay",
      icon: AlertTriangle,
      active: false,
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200">
        <Link
          href="/admin/orders"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B2A6F] text-white font-black tracking-tight text-sm">
            ST
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight text-[#0B2A6F]">
              STUKI ADMIN
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Vận hành &amp; Đơn hàng
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          aria-label="Đóng menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Nghiệp vụ
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                item.active
                  ? "bg-[#0B2A6F] text-white shadow-xs"
                  : "text-slate-700 hover:bg-slate-100 hover:text-[#0B2A6F]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer / Admin Identity */}
      <div className="border-t border-slate-200 p-4 space-y-3 bg-slate-50/70">
        {user && (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B2A6F]/10 text-[#0B2A6F]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900">
                {user.name || user.email || `Admin #${user.id}`}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                Vai trò: {user.role}
              </p>
            </div>
          </div>
        )}
        <Link
          href="/"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B2A6F] hover:text-[#0B2A6F] transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Về trang bán hàng
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
            aria-label="Mở menu quản trị"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-extrabold tracking-tight text-[#0B2A6F]">
            STUKI ADMIN
          </span>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B2A6F]"
        >
          Trang bán hàng
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 w-64 max-w-[80vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Main Workspace */}
      <div className="lg:pl-64 min-h-screen flex flex-col">
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
