import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = { title: "Connexion UNIVORA BUSINESS" };

export default function BusinessLoginPage() {
  return <AuthForm mode="login" />;
}
