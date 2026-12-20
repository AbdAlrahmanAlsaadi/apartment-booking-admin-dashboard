
import { useEffect, useState } from "react";
import { Booking } from "../../shared/api/types";
import { Badge, bookingTone, Empty, ErrorBox, IconActionButton, Loading, Modal, PageHead, Pagination } from "../../shared/components/ui";
import { fmtDate, fmtMoney, fmtNum, initials } from "../../shared/lib/format";
import { useLanguage, TranslationKey } from "../../shared/i18n/LanguageContext";
import { useBookings, useCancelBooking } from "./hooks";

export default function BookingsPage() {
  const { t } = useLanguage();
  const bookingStatuses = ["pending_owner", "approved", "rejected", "modification_pending", "cancelled", "completed"];
  const [search, setSearch] = useState(""); const [debounced, setDebounced] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [status, setStatus] = useState(""); const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reason, setReason] = useState(""); const [notice, setNotice] = useState("");
  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 400); return () => clearTimeout(t); }, [search]);
  const query = useBookings(
    { status: status || undefined, search: debounced || undefined, page },
    !!selected || !!cancelling || searchFocused || search !== debounced,
  );
  const cancel = useCancelBooking();
  const notFound = query.isError && (query.error as { status?: number }).status === 404;

  return (
    <>
      <PageHead title={t("book.title")} sub={t("book.sub")} />
      {notice && <div className="alert alert-info">{notice}</div>}
      <div className="toolbar">
        <div className="field search">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input placeholder={t("book.searchPh")} value={search} onChange={(e) => setSearch(e.target.value)} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} />
        </div>
        <div className="field"><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">{t("common.allStatuses")}</option>
          {bookingStatuses.map((k) => <option key={k} value={k}>{t(`bookingStatus.${k}` as TranslationKey)}</option>)}
        </select></div>
      </div>
      {query.isLoading ? <Loading />
        : notFound ? <div className="alert alert-info">{t("book.notFound")}</div>
        : query.isError ? <ErrorBox message={(query.error as Error).message} retry={() => query.refetch()} />
        : !query.data!.data.length ? <Empty title={t("book.empty")} sub={t("book.emptySub")} />
        : <div className="card"><div className="table-wrap"><table>
          <thead><tr><th>{t("book.colTenant")}</th><th>{t("book.colApartment")}</th><th>{t("book.colStay")}</th><th>{t("book.colAmount")}</th><th>{t("book.colStatus")}</th><th>{t("common.actions")}</th></tr></thead>
          <tbody>{query.data!.data.map((b) => (
            <tr key={b.id}>
              <td><div className="person"><div className="avatar">{initials(b.tenant?.fullName || "?")}</div>
                <div><b>{b.tenant?.fullName || "—"}</b><span>{b.tenant?.phone || ""}</span></div></div></td>
              <td><b style={{ color: "var(--heading)" }}>{b.apartment?.title || "—"}</b>
                <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{b.apartment ? `${b.apartment.governorate} · ${b.apartment.city}` : ""}</div></td>
              <td>{fmtDate(b.checkIn)} ← {fmtDate(b.checkOut)}
                <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{t("book.nightsGuests", { nights: fmtNum(b.nights), guests: fmtNum(b.guests) })}</div></td>
              <td><b style={{ color: "var(--heading)" }}>{fmtMoney(b.totalPrice, b.apartment?.currency)}</b>
                <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{t(`payment.${b.paymentMethod}` as TranslationKey) || b.paymentMethod}</div></td>
              <td><Badge tone={bookingTone(b.status)}>{t(`bookingStatus.${b.status}` as TranslationKey)}</Badge></td>
              <td><div className="row-actions">
                <IconActionButton icon="details" label={t("book.detailsOf", { name: b.tenant?.fullName || t("book.tenantFallback") })} onClick={() => setSelected(b)} />
                {!["cancelled", "completed", "rejected"].includes(b.status) &&
                  <IconActionButton icon="cancel" label={t("book.cancelOf", { name: b.tenant?.fullName || t("book.tenantFallback") })} tone="red" onClick={() => setCancelling(b)} />}
              </div></td>
            </tr>))}</tbody></table></div>
          <Pagination p={query.data!.pagination} onPage={setPage} /></div>}

      {selected && (
        <Modal title={t("book.detailsTitle")} onClose={() => setSelected(null)} wide>
          <div className="modal-body"><dl className="detail-grid">
            <div><dt>{t("book.apartment")}</dt><dd>{selected.apartment?.title || "—"}</dd></div>
            <div><dt>{t("book.tenant")}</dt><dd>{selected.tenant?.fullName || "—"}</dd></div>
            <div><dt>{t("book.owner")}</dt><dd>{selected.apartment?.owner?.fullName || "—"}</dd></div>
            <div><dt>{t("book.status")}</dt><dd>{t(`bookingStatus.${selected.status}` as TranslationKey)}</dd></div>
            <div><dt>{t("book.checkInOut")}</dt><dd>{fmtDate(selected.checkIn)} ← {fmtDate(selected.checkOut)}</dd></div>
            <div><dt>{t("book.nightsGuestsLabel")}</dt><dd>{t("book.nightsGuests", { nights: fmtNum(selected.nights), guests: fmtNum(selected.guests) })}</dd></div>
            <div><dt>{t("book.pricePerNight")}</dt><dd>{fmtMoney(selected.pricePerNight, selected.apartment?.currency)}</dd></div>
            <div><dt>{t("book.total")}</dt><dd>{fmtMoney(selected.totalPrice, selected.apartment?.currency)}</dd></div>
            <div><dt>{t("book.paymentMethod")}</dt><dd>{t(`payment.${selected.paymentMethod}` as TranslationKey) || selected.paymentMethod} · {selected.paymentStatus}</dd></div>
            <div><dt>{t("book.guestAddress")}</dt><dd>{selected.guestAddress}</dd></div>
            <div><dt>{t("book.createdAt")}</dt><dd>{fmtDate(selected.createdAt)}</dd></div>
            {selected.notes && <div><dt>{t("book.notes")}</dt><dd>{selected.notes}</dd></div>}
            {selected.cancellationReason && <div><dt>{t("book.cancellationReason")}</dt><dd>{selected.cancellationReason}</dd></div>}
          </dl></div>
        </Modal>)}
      {cancelling && (
        <Modal title={t("book.cancelTitle")} onClose={() => setCancelling(null)}>
          <div className="modal-body">
            <p style={{ marginBottom: 14 }}>{t("book.cancelBody1")} <b>{cancelling.tenant?.fullName}</b> {t("book.cancelBody2")} <b>{cancelling.apartment?.title}</b>.</p>
            <label className="lbl" htmlFor="cancel-reason">{t("book.cancelReason")}</label>
            <textarea id="cancel-reason" className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("book.cancelReasonPh")} />
            <div className="modal-actions">
              <button className="btn btn-danger" disabled={cancel.isPending}
                onClick={async () => {
                  try { await cancel.mutateAsync({ id: cancelling.id, reason: reason.trim() || "Cancelled by admin" }); setNotice(t("book.cancelled")); setCancelling(null); setReason(""); }
                  catch (e) { setNotice(e instanceof Error ? e.message : t("book.cancelFailed")); }
                }}>{t("book.confirmCancel")}</button>
              <button className="btn btn-ghost" onClick={() => setCancelling(null)}>{t("common.back")}</button>
            </div>
          </div>
        </Modal>)}
    </>
  );
}
