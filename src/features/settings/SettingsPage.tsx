
import { FormEvent, useState } from "react";
import { PageHead } from "../../shared/components/ui";
import { fmtDate } from "../../shared/lib/format";
import { useLanguage, TranslationKey, Lang } from "../../shared/i18n/LanguageContext";
import { useAuth } from "../auth/AuthContext";
import { useUpdatePreferences, useUpdateProfile } from "./hooks";
import { useTheme, Theme } from "../../shared/theme/ThemeContext";

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [language, setLanguage] = useState(user?.language || "ar");
  const [theme, setTheme] = useState(user?.theme || "light");
  const [notice, setNotice] = useState(""); const [error, setError] = useState("");
  const profile = useUpdateProfile(); const prefs = useUpdatePreferences(); const { setTheme: applyTheme } = useTheme();
  const { t, dir, setLang } = useLanguage();

  async function save(e: FormEvent) {
    e.preventDefault(); setNotice(""); setError("");
    try {
      const updated = await profile.mutateAsync({ firstName: firstName.trim(), lastName: lastName.trim() });
      const withPrefs = await prefs.mutateAsync({ language, theme });
      setUser({ ...updated, ...withPrefs }); setLang(language as Lang); setNotice(t("settings.saved"));
    } catch (err) { setError(err instanceof Error ? err.message : t("settings.saveFailed")); }
  }
  if (!user) return null;
  return (
    <>
      <PageHead title={t("settings.title")} sub={t("settings.sub")} />
      {notice && <div className="alert alert-ok">{notice}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="grid-2">
        <form className="card pad" onSubmit={save}>
          <h2 style={{ fontSize: 17, color: "var(--heading)", marginBottom: 18 }}>{t("settings.profile")}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div><label className="lbl" htmlFor="fn">{t("settings.firstName")}</label>
              <input id="fn" className="input" style={{ width: "100%" }} value={firstName} onChange={(e) => setFirstName(e.target.value)} required /></div>
            <div><label className="lbl" htmlFor="ln">{t("settings.lastName")}</label>
              <input id="ln" className="input" style={{ width: "100%" }} value={lastName} onChange={(e) => setLastName(e.target.value)} required /></div>
            <div><label className="lbl" htmlFor="lang">{t("settings.language")}</label>
              <select id="lang" className="input" style={{ width: "100%" }} value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="ar">العربية</option><option value="en">English</option></select></div>
            <div><label className="lbl" htmlFor="theme">{t("settings.appearance")}</label>
              <select id="theme" className="input" style={{ width: "100%" }} value={theme} onChange={(e) => { setTheme(e.target.value); applyTheme(e.target.value as Theme); }}>
                <option value="light">{t("settings.light")}</option><option value="dark">{t("settings.dark")}</option></select></div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 20 }} disabled={profile.isPending || prefs.isPending}>
            {profile.isPending || prefs.isPending ? t("settings.saving") : t("settings.save")}</button>
        </form>
        <div className="card pad">
          <h2 style={{ fontSize: 17, color: "var(--heading)", marginBottom: 18 }}>{t("settings.accountInfo")}</h2>
          <dl className="detail-grid" style={{ gridTemplateColumns: "1fr" }}>
            <div><dt>{t("settings.fullName")}</dt><dd>{user.fullName}</dd></div>
            <div><dt>{t("settings.phone")}</dt><dd dir="ltr" style={{ textAlign: dir === "rtl" ? "right" : "left" }}>{user.phone}</dd></div>
            <div><dt>{t("settings.role")}</dt><dd>{t(`role.${user.role}` as TranslationKey)}</dd></div>
            <div><dt>{t("settings.createdAt")}</dt><dd>{fmtDate(user.createdAt)}</dd></div>
          </dl>
        </div>
      </div>
    </>
  );
}
