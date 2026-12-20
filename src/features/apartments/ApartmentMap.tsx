import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLanguage } from "../../shared/i18n/LanguageContext";

/**
 * Interactive OpenStreetMap (Leaflet, free, no API key) showing the
 * apartment location with a marker. Clicking the marker — or the
 * "Open in Maps" link below — opens the location in Google Maps.
 */
export default function ApartmentMap({
  latitude, longitude, title, address,
}: {
  latitude: number;
  longitude: number;
  title: string;
  address: string;
}) {
  const { t } = useLanguage();
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const map = L.map(hostRef.current, { scrollWheelZoom: false })
      .setView([latitude, longitude], 15);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);
    // Inline SVG pin: avoids Leaflet's default marker image assets,
    // which break under Vite bundling.
    const pin = L.divIcon({
      className: "apt-map-pin",
      html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg">
        <path d="M17 1C8.7 1 2 7.7 2 16c0 10.5 15 27 15 27s15-16.5 15-27C32 7.7 25.3 1 17 1Z" fill="#b3261e" stroke="#fff" stroke-width="2"/>
        <circle cx="17" cy="16" r="6" fill="#fff"/></svg>`,
      iconSize: [34, 44],
      iconAnchor: [17, 43],
      popupAnchor: [0, -40],
    });
    const marker = L.marker([latitude, longitude], { icon: pin }).addTo(map);
    const popup = document.createElement("div");
    const strong = document.createElement("b");
    strong.textContent = title;
    const span = document.createElement("div");
    span.textContent = address;
    popup.append(strong, span);
    marker.bindPopup(popup).openPopup();
    // The map mounts inside a modal that animates in; make sure
    // Leaflet measures the final size so tiles fill the box.
    const timer = setTimeout(() => map.invalidateSize(), 250);
    return () => { clearTimeout(timer); map.remove(); };
  }, [latitude, longitude, title, address]);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  return (
    <div className="apt-map-wrap">
      <div className="apt-map-head">
        <h3>{t("apt.mapTitle")}</h3>
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer">{t("apt.openInMaps")} ↗</a>
      </div>
      <div ref={hostRef} className="apt-map" dir="ltr" role="img" aria-label={t("apt.mapTitle")} />
    </div>
  );
}
