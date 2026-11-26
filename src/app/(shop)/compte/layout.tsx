import type { Metadata } from "next";
import AuthProvider from "@/components/AuthProvider";
import AccountShell from "./AccountShell";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AccountShell>{children}</AccountShell>
    </AuthProvider>
  );
}
