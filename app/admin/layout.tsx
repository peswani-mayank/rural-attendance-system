/**
 * ============================================================================
 * PROTECTED ADMIN & TEACHER SECTION LAYOUT (app/admin/layout.tsx)
 * Wraps every /admin/* route inside AuthGuard so users must log in first
 * and teachers cannot access administrator-only pages by typing URLs directly.
 * ============================================================================
 */
import type { ReactNode } from "react";
import AuthGuard from "@/components/AuthGuard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
