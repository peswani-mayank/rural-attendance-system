// Responsive navigation sidebar (mobile top bar + slide-over drawer < lg, fixed sidebar >= lg).
// Filters navigation items based on user role (hiding adminOnly links for teachers).
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardCheck,
  BarChart3,
  Settings,
  School,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/languageContext";
import { useAuth } from "@/lib/authContext";

export default function Sidebar() {
  // Paragraph 1: Hooks for active route highlighting, translations, auth role, and mobile drawer toggle
  const pathname = usePathname();
  const { t, language } = useLanguage();
  const { user, role, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Paragraph 2: Complete sidebar navigation menu with adminOnly flags for RBAC filtering
  const allNavigation = [
    {
      name: t.dashboard,
      href: "/admin/dashboard",
      icon: LayoutDashboard,
      adminOnly: false,
    },
    {
      name: language === "hi" ? "कैमरा से उपस्थिति लें" : "Take Attendance (AI)",
      href: "/admin/attendance/capture",
      icon: ClipboardCheck,
      adminOnly: false,
    },
    {
      name: t.attendance,
      href: "/admin/attendance",
      icon: ClipboardCheck,
      adminOnly: false,
    },
    {
      name: t.students,
      href: "/admin/students",
      icon: Users,
      adminOnly: false,
    },
    {
      name: t.teachers,
      href: "/admin/teachers",
      icon: GraduationCap,
      adminOnly: true,
    },
    {
      name: t.classes,
      href: "/admin/classes",
      icon: School,
      adminOnly: true,
    },
    {
      name: t.reports,
      href: "/admin/reports",
      icon: BarChart3,
      adminOnly: true,
    },
  ];

  // Filter out admin-only routes when a teacher is signed in
  const navigation = allNavigation.filter((item) =>
    role === "teacher" ? !item.adminOnly : true
  );

  // Shared sidebar body rendered inside both the mobile drawer and the desktop aside
  function renderSidebarContent(onNavigate?: () => void) {
    return (
      <>
        {/* Logo */}
        <div className="mb-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
              <School size={24} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-primary">RuralAttend</h1>
              <p className="text-xs text-muted">Attendance System</p>
            </div>
          </div>

          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-foreground lg:hidden cursor-pointer"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          {t.mainMenu}
        </p>

        <nav className="flex-1 space-y-1.5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href === "/admin/dashboard" && pathname === "/");

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-white font-semibold shadow-xs"
                    : "text-muted hover:bg-light-green hover:text-primary"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Navigation */}
        <div className="mt-6 space-y-1.5 border-t border-border pt-4">
          {user && (
            <div className="mb-2 rounded-lg bg-light-green/60 p-2.5 text-xs">
              <p className="font-bold text-primary truncate">{user.name}</p>
              <p className="text-[11px] text-muted flex items-center justify-between">
                <span>
                  {user.role === "admin"
                    ? language === "hi"
                      ? "प्रशासक"
                      : "Administrator"
                    : language === "hi"
                    ? "शिक्षक"
                    : "Teacher"}
                </span>
                {user.assignedClass && (
                  <span className="font-semibold text-emerald-800">
                    {user.assignedClass}
                  </span>
                )}
              </p>
            </div>
          )}

          <Link
            href="/admin/settings"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-muted hover:bg-light-green hover:text-primary transition-colors"
          >
            <Settings size={19} />
            {t.settings}
          </Link>

          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              logout();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-danger hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut size={19} />
            {t.logout}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Mobile Top Bar (< lg) */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface px-4 py-3 shadow-2xs lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
            <School size={20} />
          </div>
          <div>
            <span className="block text-sm font-bold text-primary leading-tight">
              RuralAttend
            </span>
            <span className="block text-[10px] text-muted leading-tight">
              Attendance System
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-light-green hover:text-primary transition-colors cursor-pointer"
        >
          <Menu size={18} />
          <span>{t.mainMenu}</span>
        </button>
      </div>

      {/* Mobile Slide-Over Drawer (< lg) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-border bg-surface p-5 shadow-2xl">
            {renderSidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar (>= lg) */}
      <aside className="hidden lg:flex min-h-screen w-64 shrink-0 flex-col border-r border-border bg-surface p-5">
        {renderSidebarContent()}
      </aside>
    </>
  );
}
