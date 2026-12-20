
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { mediaUrl } from "../../shared/api/client";
import { User } from "../../shared/api/types";
import { Badge, Empty, ErrorBox, IconActionButton, Loading, Modal, PageHead, Pagination, userTone } from "../../shared/components/ui";
import { fmtDate, initials } from "../../shared/lib/format";
import { useLanguage, TranslationKey } from "../../shared/i18n/LanguageContext";
import { identityImage } from "./api";
import { useUserActions, useUsers } from "./hooks";

type Dialog = { kind: "reject" | "delete" | "identity" | "details"; user: User } | null;

export default function UsersPage() {
  const { t, dir } = useLanguage();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(""); const [debounced, setDebounced] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [status, setStatus] = useState(params.get("status") || "");
  const [role, setRole] = useState(""); const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reason, setReason] = useState(""); const [notice, setNotice] = useState("");
  const [identityUrl, setIdentityUrl] = useState<string | null>(null);
  const [identityError, setIdentityError] = useState("");

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 400); return () => clearTimeout(t); }, [search]);
  useEffect(() => () => { if (identityUrl) URL.revokeObjectURL(identityUrl); }, [identityUrl]);

  const query = useUsers(
    { status: status || undefined, role: role || undefined, search: debounced || undefined, page },
    !!dialog || searchFocused || search !== debounced,
  );
  const actions = useUserActions();
  const busy = actions.approve.isPending || actions.reject.isPending || actions.remove.isPending;

  async function openIdentity(user: User) {
    setDialog({ kind: "identity", user }); setIdentityUrl(null); setIdentityError("");
    try { setIdentityUrl(URL.createObjectURL(await identityImage(user.id))); }
    catch (e) { setIdentityError(e instanceof Error ? e.message : t("users.identityError")); }
  }
  async function run(fn: () => Promise<unknown>, msg: string) {
    try { await fn(); setNotice(msg); setDialog(null); setReason(""); }
    catch (e) { setNotice(e instanceof Error ? e.message : t("common.error")); }
  }

  return (
    <>
      <PageHead title={t("users.title")} sub={t("users.sub")} />
      {notice && <div className="alert alert-info">{notice}</div>}
      <div className="toolbar">
        <div className="field search">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input placeholder={t("users.searchPh")} value={search} onChange={(e) => setSearch(e.target.value)} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} />
        </div>
        <div className="field"><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">{t("common.allStatuses")}</option><option value="pending">{t("userStatus.pending")}</option>
          <option value="approved">{t("userStatus.approved")}</option><option value="rejected">{t("userStatus.rejected")}</option></select></div>
        <div className="field"><select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">{t("users.allRoles")}</option><option value="owner">{t("role.owner")}</option>
          <option value="tenant">{t("role.tenant")}</option><option value="admin">{t("role.admin")}</option></select></div>
      </div>
      {query.isLoading ? <Loading />
        : query.isError ? <ErrorBox message={(query.error as Error).message} retry={() => query.refetch()} />
        : !query.data!.data.length ? <Empty title={t("users.empty")} sub={t("users.emptySub")} />
        : <div className="card"><div className="table-wrap"><table>
          <thead><tr><th>{t("users.colUser")}</th><th>{t("users.colRole")}</th><th>{t("users.colStatus")}</th><th>{t("users.colRegistered")}</th><th>{t("common.actions")}</th></tr></thead>
          <tbody>{query.data!.data.map((u) => (
            <tr key={u.id}>
              <td><div className="person">
                <div className="avatar">{u.avatarUrl ? <img src={mediaUrl(u.avatarUrl)!} alt="" /> : initials(u.fullName)}</div>
                <div><b>{u.fullName}</b><span>{u.phone}</span></div></div></td>
              <td><Badge tone="blue">{t(`role.${u.role}` as TranslationKey)}</Badge></td>
              <td><Badge tone={userTone(u.status)}>{t(`userStatus.${u.status}` as TranslationKey)}</Badge>
                {u.status === "rejected" && u.rejectionReason && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>{u.rejectionReason}</div>}</td>
              <td>{fmtDate(u.createdAt)}</td>
              <td><div className="row-actions">
                <IconActionButton icon="details" label={t("common.detailsOf", { name: u.fullName })} onClick={() => setDialog({ kind: "details", user: u })} />
                {u.hasIdentityImage && <IconActionButton icon="identity" label={t("users.identityOf", { name: u.fullName })} tone="amber" onClick={() => openIdentity(u)} />}
                {u.role !== "admin" && u.status !== "approved" &&
                  <IconActionButton icon="approve" label={t("users.approveOf", { name: u.fullName })} tone="green" disabled={busy} onClick={() => run(() => actions.approve.mutateAsync(u.id), t("users.accepted", { name: u.fullName }))} />}
                {u.role !== "admin" && u.status !== "rejected" &&
                  <IconActionButton icon="reject" label={t("users.rejectOf", { name: u.fullName })} tone="red" disabled={busy} onClick={() => setDialog({ kind: "reject", user: u })} />}
                {u.role !== "admin" &&
                  <IconActionButton icon="delete" label={t("users.deleteOf", { name: u.fullName })} tone="red" disabled={busy} onClick={() => setDialog({ kind: "delete", user: u })} />}
              </div></td>
            </tr>))}</tbody></table></div>
          <Pagination p={query.data!.pagination} onPage={setPage} /></div>}

      {dialog?.kind === "details" && (
        <Modal title={dialog.user.fullName} onClose={() => setDialog(null)}>
          <div className="modal-body"><dl className="detail-grid">
            <div><dt>{t("users.phone")}</dt><dd dir="ltr" style={{ textAlign: dir === "rtl" ? "right" : "left" }}>{dialog.user.phone}</dd></div>
            <div><dt>{t("users.role")}</dt><dd>{t(`role.${dialog.user.role}` as TranslationKey)}</dd></div>
            <div><dt>{t("users.status")}</dt><dd>{t(`userStatus.${dialog.user.status}` as TranslationKey)}</dd></div>
            <div><dt>{t("users.birthDate")}</dt><dd>{fmtDate(dialog.user.dateOfBirth)}</dd></div>
            <div><dt>{t("users.registeredAt")}</dt><dd>{fmtDate(dialog.user.createdAt)}</dd></div>
            <div><dt>{t("users.langTheme")}</dt><dd>{dialog.user.language === "ar" ? "العربية" : "English"} · {dialog.user.theme === "dark" ? t("users.dark") : t("users.light")}</dd></div>
            {dialog.user.rejectionReason && <div><dt>{t("users.rejectionReason")}</dt><dd>{dialog.user.rejectionReason}</dd></div>}
          </dl></div>
        </Modal>)}
      {dialog?.kind === "identity" && (
        <Modal title={t("users.identityTitle", { name: dialog.user.fullName })} onClose={() => setDialog(null)} wide>
          <div className="modal-body">
            {identityError ? <div className="alert alert-error">{identityError}</div>
              : identityUrl ? <img className="identity-img" src={identityUrl} alt={t("users.identityAlt")} />
              : <div className="skeleton" style={{ height: 280 }} />}
          </div>
        </Modal>)}
      {dialog?.kind === "reject" && (
        <Modal title={t("users.rejectTitle", { name: dialog.user.fullName })} onClose={() => setDialog(null)}>
          <div className="modal-body">
            <label className="lbl" htmlFor="reason">{t("users.rejectReasonLabel")}</label>
            <textarea id="reason" className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("users.rejectReasonPh")} />
            <div className="modal-actions">
              <button className="btn btn-danger" disabled={busy || !reason.trim()}
                onClick={() => run(() => actions.reject.mutateAsync({ id: dialog.user.id, reason: reason.trim() }), t("users.rejected", { name: dialog.user.fullName }))}>{t("users.confirmReject")}</button>
              <button className="btn btn-ghost" onClick={() => setDialog(null)}>{t("common.cancel")}</button>
            </div>
          </div>
        </Modal>)}
      {dialog?.kind === "delete" && (
        <Modal title={t("users.deleteTitle")} onClose={() => setDialog(null)}>
          <div className="modal-body">
            <p>{t("users.deleteBody1")} <b>{dialog.user.fullName}</b> {t("users.deleteBody2")}</p>
            <div className="modal-actions">
              <button className="btn btn-danger" disabled={busy}
                onClick={() => run(() => actions.remove.mutateAsync(dialog.user.id), t("users.deleted", { name: dialog.user.fullName }))}>{t("users.confirmDelete")}</button>
              <button className="btn btn-ghost" onClick={() => setDialog(null)}>{t("common.cancel")}</button>
            </div>
          </div>
        </Modal>)}
    </>
  );
}
