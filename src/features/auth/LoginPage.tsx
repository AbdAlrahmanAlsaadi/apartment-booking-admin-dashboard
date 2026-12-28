
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { ThemeToggle } from "../../shared/theme/ThemeContext";
import { LanguageToggle, useLanguage } from "../../shared/i18n/LanguageContext";

export default function LoginPage() {
  const { signIn } = useAuth(); const navigate = useNavigate(); const { t } = useLanguage();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { await signIn(phone.trim(), password); navigate("/"); }
    catch (err) { setError(err instanceof Error ? err.message : t("login.failed")); }
    finally { setBusy(false); }
  }
  return (
    <div className="login-shell">
      <section className="login-side login-photo">
        <div className="login-photo-inner">
          <div className="brand-mark" style={{ width: 52, height: 52 }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>
          </div>
          <p className="login-kicker">{t("login.kicker")}</p><h1>{t("login.title1")}<br/>{t("login.title2")}</h1>
          <p className="lead">{t("login.lead")}</p>
          <ul className="login-points">
            <li><i>✓</i> {t("login.point1")}</li>
            <li><i>✓</i> {t("login.point2")}</li>
            <li><i>✓</i> {t("login.point3")}</li>
          </ul>
        </div>
        <p style={{ color: "#bcd2e8", fontSize: 13, position: "relative", zIndex: 1 }}>{t("login.adminOnly")}</p>
      </section>
      <section className="login-form" style={{ position: "relative" }}><div className="login-toggles"><LanguageToggle /><ThemeToggle /></div>
        <form className="login-card reveal" onSubmit={submit}>
          <h2>{t("login.heading")}</h2>
          <p className="sub">{t("login.sub")}</p>
          {error && <div className="alert alert-error" id="login-error" role="alert">{error}</div>}
          <div className="group">
            <label className="lbl" htmlFor="phone">{t("login.phone")}</label>
            <input id="phone" className="input" dir="ltr" style={{ textAlign: "left" }} value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="username" inputMode="tel" placeholder="+963 9XX XXX XXX" aria-invalid={!!error} aria-describedby={error ? "login-error" : undefined} />
          </div>
          <div className="group">
            <label className="lbl" htmlFor="password">{t("login.password")}</label>
            <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" placeholder="••••••••" aria-invalid={!!error} aria-describedby={error ? "login-error" : undefined} />
          </div>
          <button className="btn btn-primary login-submit" disabled={busy} aria-busy={busy}>
            {busy ? <><span className="login-spinner" aria-hidden="true" />{t("login.busy")}</> : <>{t("login.submit")}<svg className="login-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></>}
          </button>
        </form>
      </section>
    </div>
  );
}
