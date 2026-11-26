"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";

/** Session Auth.js pour les seules zones qui en ont besoin (compte, connexion, admin). */
export default function AuthProvider({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
