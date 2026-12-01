/**
 * ============================================================================
 * CLIENT ROUTE AUTHENTICATION & ROLE GUARD (components/AuthGuard.tsx)
 * Ensures unauthenticated visitors are redirected to /login before seeing any
 * dashboard or management page, and blocks teachers from admin-only routes.
 * ============================================================================
 */
"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { School } from "lucide-react";
import { useAuth } from "@/lib/authContext";

// Routes restricted exclusively to Administrators (hidden for teachers)
const ADMIN_ONLY_ROUTES = [
  "/admin/teachers",
  "/admin/classes",
  "/admin/reports",
];

export default function AuthGuard({ children }: { children: ReactNode }) {
  // Paragraph 1: Read session status, role, current path, and router
  const { isAuthenticated, isLoading, role } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isAdminOnlyRoute = ADMIN_ONLY_ROUTES.some((route) =>
    pathname.startsWith(route)
  );
  const isUnauthorizedTeacher = role === "teacher" && isAdminOnlyRoute;

  // Paragraph 2: Redirect to /login if unauthenticated, or to /admin/dashboard if teacher visits an admin-only URL
  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (isUnauthorizedTeacher) {
      router.replace("/admin/dashboard");
    }
  }, [isLoading, isAuthenticated, isUnauthorizedTeacher, router]);

  // Paragraph 3: Hold rendering of protected UI until auth state is verified to prevent content flash
  if (isLoading || !isAuthenticated || isUnauthorizedTeacher) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-sm animate-pulse">
          <School size={28} />
        </div>
        <p className="mt-4 text-sm font-semibold text-foreground">
          Checking RuralAttend session...
        </p>
        <p className="mt-1 text-xs text-muted">
          Redirecting to login if not signed in
        </p>
      </div>
    );
  }

  // Paragraph 4: User is authenticated and authorized for this route
  return <>{children}</>;
}
