
import { useState } from "react";
import { useAllApartments } from "../apartments/hooks";
import { Empty, ErrorBox, Loading, PageHead, Pagination, Stars } from "../../shared/components/ui";
import { fmtDate, fmtNum, initials } from "../../shared/lib/format";
import { useLanguage } from "../../shared/i18n/LanguageContext";
import { useReviews } from "./hooks";

export default function ReviewsPage() {
  const { t, dir } = useLanguage();
  const apartments = useAllApartments();
  const [apartmentId, setApartmentId] = useState(""); const [page, setPage] = useState(1);
  const reviews = useReviews(apartmentId, page);
  const selected = apartments.data?.data.find((a) => a.id === apartmentId);
  return (
    <>
      <PageHead title={t("rev.title")} sub={t("rev.sub")} />
      <div className="toolbar"><div className="field">
        <select value={apartmentId} onChange={(e) => { setApartmentId(e.target.value); setPage(1); }} style={{ minWidth: 320 }}>
          <option value="">{t("rev.choosePh")}</option>
          {apartments.data?.data.map((a) => <option key={a.id} value={a.id}>{a.title} — {a.city} ({t("rev.reviewsCount", { count: fmtNum(a.reviewCount) })})</option>)}
        </select></div></div>
      {!apartmentId ? <Empty title={t("rev.chooseFirst")} sub={t("rev.chooseFirstSub")} />
        : reviews.isLoading ? <Loading rows={4} />
        : reviews.isError ? <ErrorBox message={(reviews.error as Error).message} retry={() => reviews.refetch()} />
        : !reviews.data!.data.length ? <Empty title={t("rev.empty")} sub={t("rev.emptySub", { title: selected?.title || "" })} />
        : <div className="card">
            {reviews.data!.data.map((r) => (
              <div className="review" key={r.id}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <div className="person"><div className="avatar">{initials(r.tenant?.fullName || "?")}</div>
                    <div><b>{r.tenant?.fullName || t("rev.tenantFallback")}</b><span style={{ direction: dir }}>{fmtDate(r.createdAt)}</span></div></div>
                  <Stars rating={r.rating} />
                </div>
                {r.comment && <p>{r.comment}</p>}
              </div>))}
            <Pagination p={reviews.data!.pagination} onPage={setPage} />
          </div>}
    </>
  );
}
