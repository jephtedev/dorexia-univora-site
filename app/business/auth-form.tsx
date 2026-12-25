"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type AuthMode = "login" | "register" | "forgot" | "reset" | "verify";

type Props = { mode: AuthMode; token?: string };

const copy: Record<AuthMode, { title: string; intro: string; button: string }> = {
  login: { title: "Connexion", intro: "Retrouvez l’espace de gestion de votre entreprise.", button: "Se connecter" },
  register: { title: "Créer votre espace", intro: "Créez votre compte et l’organisation que vous administrerez.", button: "Créer mon espace" },
  forgot: { title: "Mot de passe oublié", intro: "Indiquez votre adresse e-mail pour recevoir les instructions de réinitialisation.", button: "Demander les instructions" },
  reset: { title: "Nouveau mot de passe", intro: "Choisissez un nouveau mot de passe sécurisé.", button: "Modifier le mot de passe" },
  verify: { title: "Vérifier l’adresse e-mail", intro: "Confirmez l’adresse e-mail associée à votre compte.", button: "Vérifier mon adresse" },
};

export default function AuthForm({ mode, token = "" }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [devToken, setDevToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  const config = copy[mode];
  const endpoint: Record<AuthMode, string> = {
    login: "/api/business/auth/login",
    register: "/api/business/auth/register",
    forgot: "/api/business/auth/request-password-reset",
    reset: "/api/business/auth/reset-password",
    verify: "/api/business/auth/verify-email",
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setDevToken("");
    setSuccess(false);

    if ((mode === "register" || mode === "reset") && password !== confirmation) {
      setMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }
    if (mode === "verify" && !token) {
      setMessage("Le lien ne contient aucun jeton. Ouvrez le lien complet reçu pour vérifier votre adresse.");
      return;
    }

    const payload: Record<string, string> = {};
    if (mode === "register") Object.assign(payload, { name, organizationName, email, password });
    if (mode === "login") Object.assign(payload, { email, password });
    if (mode === "forgot") Object.assign(payload, { email });
    if (mode === "reset") Object.assign(payload, { token, password });
    if (mode === "verify") Object.assign(payload, { token });

    setBusy(true);
    try {
      const response = await fetch(endpoint[mode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({})) as {
        message?: string;
        developmentVerificationToken?: string;
        developmentResetToken?: string;
      };
      if (!response.ok) {
        setMessage(data.message || "La demande n’a pas abouti. Réessayez.");
        return;
      }
      setSuccess(true);
      setMessage(data.message || "Opération effectuée.");
      const rawToken = data.developmentVerificationToken || data.developmentResetToken || "";
      setDevToken(rawToken);
      if (mode === "login") router.replace("/business/dashboard");
    } catch {
      setMessage("Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const devLink = mode === "register" && devToken
    ? `/business/verify-email?token=${encodeURIComponent(devToken)}`
    : mode === "forgot" && devToken
      ? `/business/reset-password?token=${encodeURIComponent(devToken)}`
      : "";

  return (
    <section className="business-auth-wrap">
      <div className="business-auth-card">
        <span className="business-auth-kicker">UNIVORA BUSINESS · ACCÈS SÉCURISÉ</span>
        <h1>{config.title}</h1>
        <p className="business-auth-intro">{config.intro}</p>
        <form onSubmit={submit}>
          {mode === "register" && <>
            <label htmlFor="auth-name">Nom complet</label>
            <input className="field" id="auth-name" autoComplete="name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
            <label htmlFor="auth-organization">Nom de l’entreprise</label>
            <input className="field" id="auth-organization" required maxLength={120} value={organizationName} onChange={e => setOrganizationName(e.target.value)} />
          </>}
          {(mode === "login" || mode === "register" || mode === "forgot") && <>
            <label htmlFor="auth-email">Adresse e-mail</label>
            <input className="field" id="auth-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
          </>}
          {(mode === "login" || mode === "register" || mode === "reset") && <>
            <label htmlFor="auth-password">{mode === "login" ? "Mot de passe" : "Nouveau mot de passe"}</label>
            <input className="field" id="auth-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} />
            {mode !== "login" && <p className="form-note">12 caractères minimum, avec au moins une minuscule, une majuscule et un chiffre.</p>}
          </>}
          {(mode === "register" || mode === "reset") && <>
            <label htmlFor="auth-confirm">Confirmer le mot de passe</label>
            <input className="field" id="auth-confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmation} onChange={e => setConfirmation(e.target.value)} />
          </>}
          {mode === "verify" && <p className="business-auth-token-note">{token ? "Un jeton de vérification est présent dans le lien." : "Jeton de vérification absent."}</p>}
          <button className="btn btn-primary business-auth-submit" type="submit" disabled={busy}>
            {busy ? "Traitement…" : config.button}
          </button>
        </form>
        {message && <p className={success ? "business-auth-message is-success" : "business-auth-message is-error"} role="status" aria-live="polite">{message}</p>}
        {devLink && <div className="business-auth-dev">
          <strong>Lien de test — environnement de développement</strong>
          <p>Le fournisseur d’e-mail n’est pas encore configuré. Utilisez ce lien uniquement en local :</p>
          <Link href={devLink}>Continuer le test</Link>
        </div>}
        {mode === "register" && devToken && <p className="form-note">Ce jeton n’est affiché que si le serveur fonctionne en mode développement.</p>}
        <nav className="business-auth-links" aria-label="Liens d’authentification">
          {mode !== "login" && <Link href="/business/login">Connexion</Link>}
          {mode !== "register" && <Link href="/business/register">Créer un compte</Link>}
          {mode !== "forgot" && mode !== "reset" && <Link href="/business/forgot-password">Mot de passe oublié ?</Link>}
          {mode === "login" && <Link href="/univora-business-demo">Voir la démonstration</Link>}
        </nav>
      </div>
      <p className="business-auth-footnote">UNIVORA BUSINESS est en développement. N’utilisez pas de données réelles dans cet environnement de test.</p>
    </section>
  );
}
