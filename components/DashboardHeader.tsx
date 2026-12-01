// Top dashboard header bar containing bilingual toggle, live sync badge, user profile, and password modal.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  UserCircle,
  Globe,
  LogOut,
  KeyRound,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Users,
  School,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import SyncStatusBadge from "@/components/SyncStatusBadge";
import { useLanguage } from "@/lib/languageContext";
import { useAuth } from "@/lib/authContext";
import { offlineDb } from "@/lib/offlineDb";

interface SearchResultItem {
  id: string;
  label: string;
  sublabel: string;
  type: "student" | "class" | "teacher" | "page";
  href: string;
}

export default function DashboardHeader() {
  // Paragraph 1: Access active language translations, router, and current authenticated user/role
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { user, role, logout, setTeacherPassword, setAdminPassword } = useAuth();

  // Global search bar state & outside-click ref
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  // Paragraph 2: State for the in-app Change Password modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>("");
  const [modalSuccess, setModalSuccess] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Close search dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Query IndexedDB (students, classes, teachers) and navigation routes whenever searchQuery changes
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return;
    }

    let cancelled = false;
    async function runSearch() {
      try {
        const [students, classes, teachers] = await Promise.all([
          offlineDb.students.toArray(),
          offlineDb.classes.toArray(),
          role === "admin" ? offlineDb.teachers.toArray() : Promise.resolve([]),
        ]);

        const classNameMap = new Map(classes.map((c) => [c.id, c.name]));
        const matches: SearchResultItem[] = [];

        // Match students by name or roll number
        for (const st of students) {
          if (
            st.name.toLowerCase().includes(q) ||
            st.rollNumber.toLowerCase().includes(q)
          ) {
            matches.push({
              id: `stu-${st.id}`,
              label: `${st.name} (#${st.rollNumber})`,
              sublabel: classNameMap.get(st.classId) || "Student",
              type: "student",
              href: `/admin/students?classId=${encodeURIComponent(st.classId)}&search=${encodeURIComponent(st.rollNumber)}`,
            });
          }
        }

        // Match classes by name or grade
        for (const cls of classes) {
          if (
            cls.name.toLowerCase().includes(q) ||
            cls.grade.toLowerCase().includes(q)
          ) {
            matches.push({
              id: `cls-${cls.id}`,
              label: cls.name,
              sublabel: `Section ${cls.section} • View Class Students`,
              type: "class",
              href: `/admin/students?classId=${encodeURIComponent(cls.id)}`,
            });
          }
        }

        // Match teachers (admin only)
        for (const tch of teachers) {
          if (
            tch.name.toLowerCase().includes(q) ||
            tch.assignedClass.toLowerCase().includes(q) ||
            tch.subject.toLowerCase().includes(q)
          ) {
            matches.push({
              id: `tch-${tch.id}`,
              label: tch.name,
              sublabel: `${tch.assignedClass} • ${tch.subject}`,
              type: "teacher",
              href: "/admin/teachers",
            });
          }
        }

        // Match quick navigation pages respecting RBAC role
        const pages = [
          { name: t.dashboard, href: "/admin/dashboard", adminOnly: false },
          { name: "Take Attendance (AI)", href: "/admin/attendance/capture", adminOnly: false },
          { name: t.attendance, href: "/admin/attendance", adminOnly: false },
          { name: t.students, href: "/admin/students", adminOnly: false },
          { name: t.classes, href: "/admin/classes", adminOnly: true },
          { name: t.teachers, href: "/admin/teachers", adminOnly: true },
          { name: t.reports, href: "/admin/reports", adminOnly: true },
          { name: t.settings, href: "/admin/settings", adminOnly: false },
        ];
        for (const pg of pages) {
          if (role === "teacher" && pg.adminOnly) continue;
          if (pg.name.toLowerCase().includes(q)) {
            matches.push({
              id: `pg-${pg.href}`,
              label: pg.name,
              sublabel: "Page",
              type: "page",
              href: pg.href,
            });
          }
        }

        if (!cancelled) {
          setSearchResults(matches.slice(0, 8));
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      }
    }

    runSearch();
    return () => {
      cancelled = true;
    };
  }, [searchQuery, role, t]);

  const visibleSearchResults = searchQuery.trim() ? searchResults : [];

  function handleSelectSearchResult(href: string) {
    setIsSearchOpen(false);
    setSearchQuery("");
    router.push(href);
  }

  // Paragraph 3: Validate and update password locally in IndexedDB + sync to MongoDB if online
  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setModalError("");
    setModalSuccess("");

    // Check minimum 4-character length (allows 4-digit PINs or full passwords)
    if (!newPassword || newPassword.trim().length < 4) {
      setModalError(
        language === "hi"
          ? "पासवर्ड कम से कम 4 अक्षरों का होना चाहिए"
          : "Password must be at least 4 characters long"
      );
      return;
    }

    // Confirm both password fields match
    if (newPassword.trim() !== confirmPassword.trim()) {
      setModalError(t.passwordsDoNotMatch);
      return;
    }

    // Route update to either teacher or administrator credentials store
    setIsSubmitting(true);
    let res: { success: boolean; error?: string };

    if (role === "teacher" && user) {
      res = await setTeacherPassword(user.id, newPassword);
    } else if (user) {
      res = await setAdminPassword(user.email, newPassword, user.name);
    } else {
      res = { success: false, error: "Not logged in" };
    }

    setIsSubmitting(false);

    // Show confirmation and close modal after brief delay
    if (res.success) {
      setModalSuccess(t.passwordSetSuccess);
      setTimeout(() => {
        setIsPasswordModalOpen(false);
        setNewPassword("");
        setConfirmPassword("");
        setModalSuccess("");
      }, 1200);
    } else {
      setModalError(res.error || "Failed to update password");
    }
  }

  // Paragraph 4: Derive localized greeting and role display labels
  const displayName = user
    ? user.name
    : language === "hi"
    ? "प्रशासक"
    : "Administrator";

  const welcomeText = user
    ? (language === "hi" ? `स्वागत है, ${user.name}` : `Welcome back, ${user.name}`)
    : t.welcomeAdmin;

  return (
    <>
      {/* Header Bar: Title on top-left, Profile/Logout ALWAYS pinned top-right, utility pills inline on xl+ */}
      <header className="mb-6 lg:mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 sm:pb-5">
        {/* Top-Left: Welcome message and assigned class pill */}
        <div className="order-1 min-w-0">
          <p className="text-xs sm:text-sm text-muted truncate">{welcomeText}</p>
          <h2 className="mt-1 text-lg sm:text-xl font-bold text-foreground flex flex-wrap items-center gap-2">
            <span className="whitespace-nowrap">{t.schoolOverview}</span>
            {user?.assignedClass && (
              <span className="whitespace-nowrap rounded-full bg-light-green px-2.5 py-0.5 text-xs font-semibold text-primary">
                {user.assignedClass}
              </span>
            )}
          </h2>
        </div>

        {/* Utility Controls: inline before Profile on xl+, wraps cleanly to second row on smaller screens */}
        <div className="order-3 xl:order-2 flex w-full xl:w-auto xl:ml-auto flex-wrap items-center gap-2.5">
          {/* Language Switcher Toggle */}
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            className="flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-primary/30 bg-light-green px-3 py-1.5 text-xs font-bold text-primary hover:bg-emerald-200 transition cursor-pointer shadow-xs"
            title="Switch Language / भाषा बदलें"
          >
            <Globe size={15} />
            <span>{language === "en" ? "हिन्दी (HI)" : "English (EN)"}</span>
          </button>

          {/* Offline / Online Sync Indicator */}
          <SyncStatusBadge />

          {/* Working Global Search Box (Students, Classes, Teachers & Pages) */}
          <div ref={searchContainerRef} className="relative flex-1 min-w-[180px] sm:flex-none sm:w-56">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/30">
              <Search size={16} className="text-muted shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setIsSearchOpen(false);
                  } else if (e.key === "Enter" && visibleSearchResults.length > 0) {
                    e.preventDefault();
                    handleSelectSearchResult(visibleSearchResults[0].href);
                  }
                }}
                placeholder={t.searchPlaceholder}
                aria-label="Search students, classes, or pages"
                className="w-full bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  aria-label="Clear search"
                  className="text-muted hover:text-foreground cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {isSearchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 left-0 sm:left-auto sm:w-80 mt-2 rounded-xl border border-border bg-surface shadow-xl z-40 max-h-80 overflow-y-auto divide-y divide-border">
                {visibleSearchResults.length > 0 ? (
                  visibleSearchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSearchResult(item.href)}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-light-green/60 transition flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-light-green text-primary">
                          {item.type === "student" ? (
                            <Users size={14} />
                          ) : item.type === "class" ? (
                            <School size={14} />
                          ) : item.type === "teacher" ? (
                            <GraduationCap size={14} />
                          ) : (
                            <ArrowRight size={14} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-muted truncate">
                            {item.sublabel}
                          </p>
                        </div>
                      </div>
                      <ArrowRight size={13} className="text-muted shrink-0" />
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-4 text-center text-xs text-muted">
                    {language === "hi"
                      ? `"${searchQuery}" के लिए कोई परिणाम नहीं मिला`
                      : `No results found for "${searchQuery}"`}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="Notifications"
            className="shrink-0 rounded-lg border border-border bg-surface p-2 text-muted hover:bg-light-green hover:text-primary transition-colors cursor-pointer"
          >
            <Bell size={18} />
          </button>
        </div>

        {/* Top-Right Corner: User Profile Badge, Change Password & Logout ALWAYS on row 1 right */}
        <div className="order-2 xl:order-3 ml-auto xl:ml-0 shrink-0">
          {user ? (
            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface p-1.5 pr-2.5 sm:pr-3 shadow-2xs">
              <UserCircle size={28} className="text-primary shrink-0" />
              <div className="hidden text-left sm:block">
                <span className="block text-xs font-bold text-foreground leading-tight truncate max-w-[140px]">
                  {displayName}
                </span>
                <span className="block text-[10px] text-muted">
                  {role === "teacher"
                    ? (language === "hi" ? "शिक्षक" : "Teacher")
                    : (language === "hi" ? "प्रशासक" : "Administrator")}
                </span>
              </div>

              {/* Change Password Button */}
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(true)}
                title={t.changePassword}
                className="ml-0.5 rounded-md p-1.5 text-muted hover:bg-light-green hover:text-primary transition cursor-pointer"
              >
                <KeyRound size={16} />
              </button>

              {/* Logout Button */}
              <button
                type="button"
                onClick={logout}
                title={t.logout}
                className="rounded-md p-1.5 text-muted hover:bg-red-50 hover:text-danger transition cursor-pointer"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition"
            >
              <UserCircle size={16} />
              <span>{t.loginButton}</span>
            </Link>
          )}
        </div>
      </header>

      {/* Change Password In-App Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-surface p-6 shadow-xl border border-border">
            <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <KeyRound size={18} className="text-primary" />
                <span>{t.changePassword}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="rounded-lg p-1 text-muted hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-600" />
                <span>{modalError}</span>
              </div>
            )}

            {modalSuccess && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-800">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-green-600" />
                <span>{modalSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t.newPassword}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder={
                      language === "hi"
                        ? "नया पासवर्ड या 4-अंकीय पिन"
                        : "New password or 4-digit PIN"
                    }
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="w-full rounded-xl border border-border bg-white pl-3 pr-9 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-muted hover:text-foreground"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  {t.confirmPassword}
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t.confirmPassword}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted hover:bg-gray-100"
                >
                  {language === "hi" ? "रद्द करें" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-primary px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {isSubmitting ? "..." : (language === "hi" ? "सहेजें" : "Save Password")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
