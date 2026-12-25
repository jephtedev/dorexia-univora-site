"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/business/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.message || "La déconnexion n’a pas abouti.");
        return;
      }
      router.replace("/business/login");
      router.refresh();
    } catch {
      setError("Impossible de joindre le serveur.");
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <button className="btn btn-light" type="button" onClick={logout} disabled={busy}>
      {busy ? "Déconnexion…" : "Se déconnecter"}
    </button>
    {error && <p className="business-auth-message is-error" role="alert">{error}</p>}
  </div>;
}
