import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import AuthProvider from "@/components/AuthProvider";
import { Toaster } from "@/lib/toast";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AdminShell>{children}</AdminShell>
      <Toaster />
    </AuthProvider>
  );
}
