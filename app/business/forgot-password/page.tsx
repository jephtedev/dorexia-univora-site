import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = { title: "Mot de passe oublié — UNIVORA BUSINESS" };

export default function BusinessForgotPasswordPage() {
  return <AuthForm mode="forgot" />;
}
