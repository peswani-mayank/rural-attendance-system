// Top dashboard header bar containing bilingual toggle, live sync badge, user profile, and password modal.
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  UserCircle,
  Globe,
  LogOut,
  KeyRound,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import SyncStatusBadge from "@/components/SyncStatusBadge";
import { useLanguage } from "@/lib/languageContext";
import { useAuth } from "@/lib/authContext";

export default function DashboardHeader() {
  // Paragraph 1: Access active language translations and current authenticated user/role
  const { language, setLanguage, t } = useLanguage();
  const { user, role, logout, setTeacherPassword, setAdminPassword } = useAuth();

  // Paragraph 2: State for the in-app Change Password modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>("");
  const [modalSuccess, setModalSuccess] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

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
