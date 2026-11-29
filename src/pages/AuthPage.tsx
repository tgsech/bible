import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authClient, useSession } from "../lib/authClient";
import { useLanguage } from "../i18n/LanguageContext";
import "./AuthPage.css";

type Mode = "signin" | "signup";

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: session, isPending: sessionPending } = useSession();
  const { t } = useLanguage();

  // ?mode=signup lets other pages (the landing page's "Sign up" CTA) land
  // directly on the sign-up tab instead of everyone always hitting sign-in
  // first and having to switch tabs themselves.
  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error: authError } =
      mode === "signup"
        ? await authClient.signUp.email({ email, password, name })
        : await authClient.signIn.email({ email, password });

    setLoading(false);

    if (authError) {
      setError(authError.message ?? t("auth.genericError"));
      return;
    }

    navigate("/");
  };

  const handleGoogle = async () => {
    setError(null);
    // callbackURL must be absolute, not "/" - the actual redirect after
    // Google's OAuth callback happens server-side, on the backend
    // (api.tgsech.ca/api/auth/callback/google), so a relative path
    // resolves against *that* origin, not the frontend's. window.location
    // .origin rather than a hardcoded domain so this also works against
    // localhost in dev.
    await authClient.signIn.social({ provider: "google", callbackURL: `${window.location.origin}/` });
  };

  if (sessionPending) {
    return (
      <div id="mainBody" className="authPage">
        <p>{t("common.loading")}</p>
      </div>
    );
  }

  if (session) {
    return (
      <div id="mainBody" className="authPage">
        <Link to="/" className="backHomeLink">
          {t("common.home")}
        </Link>
        <p>{t("auth.alreadySignedIn", { name: session.user.name })}</p>
        <Link to="/">{t("common.backHome")}</Link>
      </div>
    );
  }

  return (
    <div id="mainBody" className="authPage">

      <h1 className="authTitle">{t("auth.brand")}</h1>

      <div className="authTabs">
        <button
          type="button"
          className={`authTab${mode === "signin" ? " authTab--active" : ""}`}
          onClick={() => switchMode("signin")}
        >
          {t("auth.signInTab")}
        </button>
        <button
          type="button"
          className={`authTab${mode === "signup" ? " authTab--active" : ""}`}
          onClick={() => switchMode("signup")}
        >
          {t("auth.signUpTab")}
        </button>
      </div>

      {/* Only on sign-up: someone already signing in knows what their
          account is. This is the one place it's worth saying that the
          account reaches the church site too — the church site itself
          no longer explains that it borrows this one. */}
      {mode === "signup" && <p className="authSharedNote">{t("auth.sharedAccount")}</p>}

      <form className="authForm" onSubmit={handleSubmit}>
        {mode === "signup" && (
          <label className="authField">
            <span>{t("auth.name")}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
          </label>
        )}

        <label className="authField">
          <span>{t("auth.email")}</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label className="authField">
          <span>{t("auth.password")}</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={8}
            required
          />
        </label>

        {mode === "signin" && (
          <Link to="/forgot-password" className="authForgotLink">
            {t("auth.forgotPassword")}
          </Link>
        )}

        {error && <p className="authError">{error}</p>}

        <button type="submit" className="authSubmit" disabled={loading}>
          {loading ? t("auth.pleaseWait") : mode === "signup" ? t("auth.createAccount") : t("auth.signInTab")}
        </button>
      </form>

      <div className="authDivider">
        <span>{t("auth.or")}</span>
      </div>

      <button type="button" className="authGoogleButton" onClick={handleGoogle}>
        {t("auth.continueGoogle")}
      </button>
    </div>
  );
}
