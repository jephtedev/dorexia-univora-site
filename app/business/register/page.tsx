import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = { title: "Créer un compte UNIVORA BUSINESS" };

export default function BusinessRegisterPage() {
  return <AuthForm mode="register" />;
}
