import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Empty, ErrorBox, IconActionButton, Loading, Modal, PageHead, useToast, userTone } from "../../shared/components/ui";
import { fmtDate, fmtNum, initials } from "../../shared/lib/format";
import { useLanguage, TranslationKey } from "../../shared/i18n/LanguageContext";
import { useUserActions } from "../users/hooks";
import { useApartmentsOverview, useBookingStatusCounts, usePendingUsers, useStats, useUnread, useUserStatusCounts } from "./hooks";

const icons = {
  users: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 15.3c1.6.7 2.7 2.2 3 4.7"/></svg>,
  pending: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>,
  home: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>,
  calendar: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
};

function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const { lang } = useLanguage();
  const [shown, setShown] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    const start = performance.now(), dur = 900;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);
  return <>{new Intl.NumberFormat(lang === "ar" ? "ar-SY" : "en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(shown)}</>;
}

type Metric = "platform" | "users" | "bookings";
const metricTabs: { key: Metric; labelKey: TranslationKey }[] = [
  { key: "platform", labelKey: "dash.metricPlatform" },
  { key: "users", labelKey: "dash.metricUsers" },
  { key: "bookings", labelKey: "dash.metricBookings" },
];

export default function DashboardPage() {
  const { t, dir } = useLanguage();
  const [metric, setMetric] = useState<Metric>("platform");
  const [hoverBar, setHoverBar] = useState<string | null>(null);
  const [hoverSeg, setHoverSeg] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ id: string; name: string } | null>(null);
  const [reason, setReason] = useState("");
  const paused = !!rejecting;
  const stats = useStats(paused);
  const pending = usePendingUsers(paused);
  const userCounts = useUserStatusCounts(paused);
  const apartments = useApartmentsOverview(paused);
  const bookingCounts = useBookingStatusCounts(paused);
  const unread = useUnread(paused);
  const actions = useUserActions();
  const toast = useToast();

  const aptStats = useMemo(() => {
    const list = apartments.data?.data ?? [];
    const rated = list.filter((a) => a.reviewCount > 0);
    const avg = rated.length ? rated.reduce((sum, a) => sum + a.averageRating, 0) / rated.length : 0;
    const byGov = new Map<string, number>();
    list.forEach((a) => byGov.set(a.governorate, (byGov.get(a.governorate) ?? 0) + 1));
    return { avg, rated: rated.length, govs: [...byGov.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5) };
  }, [apartments.data]);

  if (stats.isLoading) return <><PageHead title={t("dash.title")} /><Loading rows={6} /></>;
  if (stats.isError) return <><PageHead title={t("dash.title")} /><ErrorBox message={(stats.error as Error).message} retry={() => stats.refetch()} /></>;
  const s = stats.data!;
  const uc = userCounts.data;
  const acceptRate = uc && uc.approved + uc.rejected > 0 ? Math.round((uc.approved / (uc.approved + uc.rejected)) * 100) : null;

  const cards = [
    { label: t("dash.totalUsers"), value: s.users, note: t("dash.ownersTenants", { owners: fmtNum(s.owners), tenants: fmtNum(s.tenants) }), icon: icons.users, gold: false, to: "/users" },
    { label: t("dash.pendingRequests"), value: s.pendingUsers, note: t("dash.needsReview"), icon: icons.pending, gold: true, to: "/users?status=pending" },
    { label: t("dash.publishedApartments"), value: s.apartments, note: t("dash.activeOnPlatform"), icon: icons.home, gold: false, to: "/apartments" },
    { label: t("dash.totalBookings"), value: s.bookings, note: t("dash.sinceLaunch"), icon: icons.calendar, gold: false, to: "/bookings" },
  ];

  const barSets: Record<Metric, { label: string; value: number; gold?: boolean }[] | null> = {
    platform: [
      { label: t("dash.users"), value: s.users }, { label: t("dash.owners"), value: s.owners },
      { label: t("dash.tenants"), value: s.tenants }, { label: t("dash.apartments"), value: s.apartments },
      { label: t("dash.bookings"), value: s.bookings, gold: true },
    ],
    users: uc ? [
      { label: t("dash.approvedPlural"), value: uc.approved }, { label: t("dash.pendingPlural"), value: uc.pending, gold: true },
      { label: t("dash.rejectedPlural"), value: uc.rejected }, { label: t("dash.ownersPlural"), value: s.owners },
      { label: t("dash.tenants"), value: s.tenants },
    ] : null,
    bookings: bookingCounts.data
      ? Object.entries(bookingCounts.data).map(([st, value], i) => ({ label: t(`bookingStatus.${st}` as TranslationKey) ?? st, value, gold: i === 1 }))
      : null,
  };
  const bars = barSets[metric];
  const max = Math.max(...(bars?.map((b) => b.value) ?? [1]), 1);
  const barTotal = bars?.reduce((sum, b) => sum + b.value, 0) ?? 0;

  const segments = uc ? [
    { key: "approved", label: t("dash.approvedPlural"), value: uc.approved, color: "#3b82c4" },
    { key: "pending", label: t("dash.pendingPlural"), value: uc.pending, color: "#c9a227" },
    { key: "rejected", label: t("dash.rejectedPlural"), value: uc.rejected, color: "#b3261e" },
  ] : [
    { key: "owners", label: t("dash.ownersPlural"), value: s.owners, color: "#3b82c4" },
    { key: "tenants", label: t("dash.tenants"), value: s.tenants, color: "#3b82c4" },
  ];
  const segTotal = Math.max(segments.reduce((sum, x) => sum + x.value, 0), 1);
  const R = 54, C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = segments.map((seg) => {
    const frac = seg.value / segTotal;
    const arc = { ...seg, dash: frac * C, start: offset, pct: Math.round(frac * 100) };
    offset += frac * C;
    return arc;
  });
  const activeSeg = arcs.find((a) => a.key === hoverSeg);

  const approve = (id: string, name: string) =>
    actions.approve.mutate(id, {
      onSuccess: () => toast(t("dash.approvedToast", { name })),
      onError: (e) => toast((e as Error).message, "error"),
    });
  const reject = () => {
    if (!rejecting || !reason.trim()) return;
    actions.reject.mutate({ id: rejecting.id, reason: reason.trim() }, {
      onSuccess: () => { toast(t("dash.rejectedToast", { name: rejecting.name })); setRejecting(null); setReason(""); },
      onError: (e) => toast((e as Error).message, "error"),
    });
  };

  return (
    <>
      <PageHead title={t("dash.title")} sub={t("dash.sub")}
        action={<IconActionButton icon="refresh" label={t("dash.refresh")} tone="slate" onClick={() => { stats.refetch(); pending.refetch(); userCounts.refetch(); toast(t("dash.refreshed")); }} />} />
      <div className="stats-grid">
        {cards.map((c, i) => (
          <Link key={c.label} to={c.to} className={`card stat reveal ${c.gold ? "gold" : ""}`} style={{ animationDelay: `${i * 70}ms` }}>
            <div className="stat-label">{c.label}<span className="stat-icon">{c.icon}</span></div>
            <div className="stat-value"><CountUp value={c.value} /></div>
            <div className="stat-note">{c.note}<span className="stat-go">{t("common.view")} {dir === "rtl" ? "←" : "→"}</span></div>
          </Link>
        ))}
      </div>

      <div className="mini-grid">
        {[
          { label: t("dash.avgRating"), value: <CountUp value={aptStats.avg} decimals={1} />, note: t("dash.ratedApartments", { count: fmtNum(aptStats.rated) }), to: "/reviews" },
          { label: t("dash.acceptRate"), value: acceptRate === null ? "—" : <><CountUp value={acceptRate} />٪</>, note: uc ? t("dash.approvedRejected", { approved: fmtNum(uc.approved), rejected: fmtNum(uc.rejected) }) : t("dash.calculating"), to: "/users" },
          { label: t("dash.unreadNotifications"), value: <CountUp value={unread.data?.unreadCount ?? 0} />, note: t("dash.adminNotifications"), to: "/notifications" },
          { label: t("dash.bookingsPerApartment"), value: <CountUp value={s.apartments ? s.bookings / s.apartments : 0} decimals={1} />, note: t("dash.bookingsPerApartmentNote"), to: "/bookings" },
        ].map((m, i) => (
          <Link key={m.label} to={m.to} className="card mini-stat reveal" style={{ animationDelay: `${280 + i * 70}ms` }}>
            <span>{m.label}</span><b>{m.value}</b><small>{m.note}</small>
          </Link>
        ))}
      </div>

      <div className="grid-2">
        <div className="card reveal" style={{ animationDelay: "420ms" }}>
          <div className="card-head">
            <h2>{t("dash.platformNumbers")}</h2>
            <div className="segmented" role="tablist">
              {metricTabs.map((tab) => (
                <button key={tab.key} role="tab" aria-selected={metric === tab.key}
                  className={metric === tab.key ? "active" : ""} onClick={() => setMetric(tab.key)}>{t(tab.labelKey)}</button>
              ))}
            </div>
          </div>
          {bars ? (
            <div className="bars" key={metric}>
              {bars.map((b, i) => (
                <div className={`bar-row ${hoverBar === b.label ? "hovered" : ""}`} key={b.label}
                  onMouseEnter={() => setHoverBar(b.label)} onMouseLeave={() => setHoverBar(null)}>
                  <span>{b.label}</span>
                  <div className="bar-track">
                    <div className={`bar-fill ${b.gold ? "gold" : ""}`}
                      style={{ width: `${Math.max(3, (b.value / max) * 100)}%`, transitionDelay: `${i * 60}ms` }} />
                  </div>
                  <b>{fmtNum(b.value)}</b>
                  {hoverBar === b.label && (
                    <div className="chart-tip">{b.label}: {fmtNum(b.value)} ({barTotal ? Math.round((b.value / barTotal) * 100) : 0}٪ {t("dash.ofTotal")})</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="pad chart-note">
              {metric === "bookings"
                ? t("dash.bookingsBreakdownNote")
                : t("common.loading")}
            </div>
          )}
          {aptStats.govs.length > 0 && (
            <div className="gov-strip">
              <span className="gov-title">{t("dash.byGovernorate")}</span>
              {aptStats.govs.map(([gov, n]) => <span key={gov} className="gov-chip">{gov} <b>{fmtNum(n)}</b></span>)}
            </div>
          )}
        </div>

        <div className="card reveal" style={{ animationDelay: "500ms" }}>
          <div className="card-head"><h2>{t("dash.userDistribution")}</h2></div>
          <div className="donut-wrap">
            <svg width="140" height="140" viewBox="0 0 140 140" className="donut">
              <circle cx="70" cy="70" r={R} fill="none" stroke="var(--line-2)" strokeWidth="16" />
              {arcs.map((a) => (
                <circle key={a.key} cx="70" cy="70" r={R} fill="none" stroke={a.color}
                  strokeWidth={hoverSeg === a.key ? 21 : 16}
                  strokeDasharray={`${Math.max(a.dash - 2, 0)} ${C}`}
                  strokeDashoffset={-a.start} transform="rotate(-90 70 70)"
                  className="donut-seg"
                  onMouseEnter={() => setHoverSeg(a.key)} onMouseLeave={() => setHoverSeg(null)} />
              ))}
              <text x="70" y="68" textAnchor="middle" className="donut-num">
                {fmtNum(activeSeg ? activeSeg.value : s.users)}
              </text>
              <text x="70" y="88" textAnchor="middle" className="donut-cap">
                {activeSeg ? `${activeSeg.label} · ${activeSeg.pct}٪` : t("dash.user")}
              </text>
            </svg>
            <div className="legend">
              {arcs.map((a) => (
                <span key={a.key} className={hoverSeg === a.key ? "hovered" : ""}
                  onMouseEnter={() => setHoverSeg(a.key)} onMouseLeave={() => setHoverSeg(null)}>
                  <i style={{ background: a.color }} />{a.label} <b>{fmtNum(a.value)}</b> <small>({a.pct}٪)</small>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="quick-links reveal" style={{ animationDelay: "580ms" }}>
        {[
          { to: "/users?status=pending", label: t("dash.reviewPending"), sub: t("dash.awaitingDecision", { count: fmtNum(s.pendingUsers) }) },
          { to: "/apartments", label: t("dash.browseApartments"), sub: t("dash.publishedCount", { count: fmtNum(s.apartments) }) },
          { to: "/bookings", label: t("dash.followBookings"), sub: t("dash.bookingsTotal", { count: fmtNum(s.bookings) }) },
          { to: "/notifications", label: t("dash.notifications"), sub: t("dash.unreadCount", { count: fmtNum(unread.data?.unreadCount ?? 0) }) },
        ].map((q) => (
          <Link key={q.to} to={q.to} className="card quick-link"><b>{q.label}</b><span>{q.sub}</span><i>{dir === "rtl" ? "←" : "→"}</i></Link>
        ))}
      </div>

      <div className="card reveal" style={{ marginTop: 16, animationDelay: "660ms" }}>
        <div className="card-head"><h2>{t("dash.latestRequests")}</h2><Link to="/users?status=pending">{t("dash.viewAll")}</Link></div>
        {pending.isLoading ? <div className="pad"><div className="skeleton" /><div className="skeleton" /></div>
          : !pending.data?.data.length ? <Empty title={t("dash.noPending")} sub={t("dash.allReviewed")} />
          : <div className="table-wrap"><table><thead><tr><th>{t("dash.colUser")}</th><th>{t("dash.colRole")}</th><th>{t("dash.colRegistered")}</th><th>{t("dash.colStatus")}</th><th>{t("dash.colQuickAction")}</th></tr></thead>
            <tbody>{pending.data.data.map((u) => (
              <tr key={u.id}>
                <td><div className="person"><div className="avatar">{initials(u.fullName)}</div><div><b>{u.fullName}</b><span>{u.phone}</span></div></div></td>
                <td>{t(`role.${u.role}` as TranslationKey)}</td><td>{fmtDate(u.createdAt)}</td>
                <td><Badge tone={userTone(u.status)}>{t(`userStatus.${u.status}` as TranslationKey)}</Badge></td>
                <td><div className="row-actions">
                  <IconActionButton icon="approve" label={t("dash.approveOf", { name: u.fullName })} tone="green" disabled={actions.approve.isPending} onClick={() => approve(u.id, u.fullName)} />
                  <IconActionButton icon="reject" label={t("dash.rejectOf", { name: u.fullName })} tone="red" onClick={() => setRejecting({ id: u.id, name: u.fullName })} />
                </div></td>
              </tr>))}</tbody></table></div>}
      </div>

      {rejecting && (
        <Modal title={t("dash.rejectTitle", { name: rejecting.name })} onClose={() => setRejecting(null)}>
          <div className="modal-body">
            <label className="lbl" htmlFor="reject-reason">{t("dash.rejectReason")}</label>
            <textarea id="reject-reason" className="input" rows={3} value={reason}
              onChange={(e) => setReason(e.target.value)} placeholder={t("dash.rejectReasonPh")} autoFocus />
            <div className="modal-actions">
              <button className="btn btn-primary" disabled={!reason.trim() || actions.reject.isPending} onClick={reject}>
                {actions.reject.isPending ? t("dash.rejecting") : t("dash.confirmReject")}
              </button>
              <button className="btn btn-ghost" onClick={() => setRejecting(null)}>{t("common.cancel")}</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
