import type { Metadata } from "next";
import RegisterForm from "./RegisterForm";

export const metadata: Metadata = { title: "Créer un compte", robots: { index: false, follow: true } };

export default function RegisterPage() {
  return <RegisterForm />;
}
