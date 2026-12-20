
import { lazy, Suspense, useEffect, useState } from "react";
import { Apartment } from "../../shared/api/types";
import { Badge, Empty, ErrorBox, IconActionButton, Loading, Modal, PageHead, Pagination, Stars } from "../../shared/components/ui";
import { fmtDate, fmtMoney, fmtNum } from "../../shared/lib/format";
import { useLanguage, TranslationKey } from "../../shared/i18n/LanguageContext";
const ApartmentMap = lazy(() => import("./ApartmentMap"));
import { useApartments } from "./hooks";

const amenityKeys = ["wifi", "ac", "kitchen", "tv", "elevator", "parking", "pool", "gym", "balcony", "heating"];

export default function ApartmentsPage() {
  const { t } = useLanguage();
  const [search, setSearch] = useState(""); const [debounced, setDebounced] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [page, setPage] = useState(1); const [selected, setSelected] = useState<Apartment | null>(null);
  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 400); return () => clearTimeout(t); }, [search]);
  const query = useApartments(
    { search: debounced || undefined, page },
    !!selected || searchFocused || search !== debounced,
  );
  return (
    <>
      <PageHead title={t("apt.title")} sub={t("apt.sub")} />
      <div className="toolbar"><div className="field search">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input placeholder={t("apt.searchPh")} value={search} onChange={(e) => setSearch(e.target.value)} onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)} />
      </div></div>
      {query.isLoading ? <Loading />
        : query.isError ? <ErrorBox message={(query.error as Error).message} retry={() => query.refetch()} />
        : !query.data!.data.length ? <Empty title={t("apt.empty")} sub={t("apt.emptySub")} />
        : <>
          <div className="apt-grid">{query.data!.data.map((a) => (
            <article className="card apt" key={a.id}>
              {a.images[0] && <img className="cover" src={a.images[0]} alt={a.title} loading="lazy" />}
              <div className="apt-body">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <h3>{a.title}</h3>
                  <Badge tone={a.isActive ? "green" : "gray"}>{a.isActive ? t("apt.active") : t("apt.inactive")}</Badge>
                </div>
                <div className="apt-meta"><span>{a.governorate} · {a.city} · {a.address}</span></div>
                <div className="apt-meta">
                  <span>{fmtNum(a.rooms)} {t("apt.rooms")}</span><span>{fmtNum(a.bathrooms)} {t("apt.bathrooms")}</span>
                  <span>{fmtNum(a.maxGuests)} {t("apt.guests")}</span><span>{fmtNum(a.areaSqm)} {t("apt.sqm")}</span>
                </div>
                <div className="apt-meta">
                  <Stars rating={a.averageRating} /><span>{a.reviewCount ? t("apt.reviewsCount", { count: fmtNum(a.reviewCount) }) : t("apt.noReviews")}</span>
                  {a.owner && <span>{t("apt.owner", { name: a.owner.fullName })}</span>}
                </div>
                <div className="apt-foot">
                  <span className="price">{fmtMoney(a.pricePerNight, a.currency)} <small>{t("apt.perNight")}</small></span>
                  <IconActionButton icon="details" label={t("common.detailsOf", { name: a.title })} onClick={() => setSelected(a)} />
                </div>
              </div>
            </article>))}</div>
          <Pagination p={query.data!.pagination} onPage={setPage} />
        </>}
      {selected && (
        <Modal title={selected.title} onClose={() => setSelected(null)} wide>
          <div className="modal-body">
            {selected.images[0] && <img className="identity-img" style={{ marginBottom: 16, maxHeight: 300, objectFit: "cover" }} src={selected.images[0]} alt={selected.title} />}
            <p style={{ marginBottom: 16, color: "var(--text)" }}>{selected.description}</p>
            <dl className="detail-grid">
              <div><dt>{t("apt.location")}</dt><dd>{selected.governorate} · {selected.city} · {selected.address}</dd></div>
              <div><dt>{t("apt.price")}</dt><dd>{fmtMoney(selected.pricePerNight, selected.currency)} {t("apt.perNight")}</dd></div>
              <div><dt>{t("apt.roomsBathsBeds")}</dt><dd>{fmtNum(selected.rooms)} / {fmtNum(selected.bathrooms)} / {fmtNum(selected.beds)}</dd></div>
              <div><dt>{t("apt.areaGuests")}</dt><dd>{fmtNum(selected.areaSqm)} {t("apt.sqm")} · {t("apt.upToGuests", { count: fmtNum(selected.maxGuests) })}</dd></div>
              <div><dt>{t("apt.ownerLabel")}</dt><dd>{selected.owner?.fullName || "—"}</dd></div>
              <div><dt>{t("apt.publishedAt")}</dt><dd>{fmtDate(selected.createdAt)}</dd></div>
              <div><dt>{t("apt.amenities")}</dt><dd>{selected.amenities.map((x) => amenityKeys.includes(x) ? t(`amenity.${x}` as TranslationKey) : x).join("، ") || "—"}</dd></div>
              <div><dt>{t("apt.rating")}</dt><dd><Stars rating={selected.averageRating} /> ({fmtNum(selected.reviewCount)})</dd></div>
              {selected.houseRules && <div><dt>{t("apt.houseRules")}</dt><dd>{selected.houseRules}</dd></div>}
            </dl>
            {selected.latitude != null && selected.longitude != null
              ? <Suspense fallback={<div className="skeleton" style={{ height: 300, marginTop: 18 }} />}>
                  <ApartmentMap latitude={selected.latitude} longitude={selected.longitude}
                    title={selected.title}
                    address={`${selected.governorate} · ${selected.city} · ${selected.address}`} />
                </Suspense>
              : <p className="apt-map-none">{t("apt.noCoordinates")}</p>}
          </div>
        </Modal>)}
    </>
  );
}
