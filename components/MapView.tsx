// Client-only component — pages must load it via next/dynamic with ssr:false.

'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapMarker {
  id?: string;
  lat: number; lng: number; title: string;
  color: string; // hex
  pulse?: boolean;
}

export interface MapCircle { lat: number; lng: number; radiusM: number; color: string }

interface Props {
  markers: MapMarker[];
  center: [number, number];
  height?: number;
  zoom?: number;
  circles?: MapCircle[];
  focus?: { lat: number; lng: number; zoom?: number; key: string } | null;
  fit?: boolean;
  onMapClick?: (lat: number, lng: number) => void;
  label?: string;
}

/** Marker titles can contain user-typed text → never inject raw HTML into popups. */
function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

export default function MapView({ markers, center, height = 320, zoom = 15, circles = [], focus, fit, onMapClick, label = 'Map' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerById = useRef<Record<string, L.Marker>>({});
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  const fitted = useRef(false);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, { scrollWheelZoom: false }).setView(center, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => clickRef.current?.(e.latlng.lat, e.latlng.lng));
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; layerRef.current = null; markerById.current = {}; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    markerById.current = {};
    circles.forEach((c) => {
      L.circle([c.lat, c.lng], { radius: c.radiusM, color: c.color, weight: 2, fillColor: c.color, fillOpacity: 0.12 }).addTo(layer);
    });
    markers.forEach((m, idx) => {
      const icon = L.divIcon({
        className: 'pc-marker',
        html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${m.color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)${m.pulse ? ';animation:pcpulse 1.6s infinite' : ''}"></span>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      const marker = L.marker([m.lat, m.lng], { icon, title: m.title, alt: m.title }).addTo(layer).bindPopup(`<strong>${escapeHtml(m.title)}</strong>`);
      markerById.current[m.id ?? String(idx)] = marker;
    });
    if (markers.length === 1 && !fit) map.setView([markers[0].lat, markers[0].lng], zoom);
    if (fit && !fitted.current && (markers.length > 0 || circles.length > 0)) {
      const pts: L.LatLngExpression[] = [...markers.map((m) => [m.lat, m.lng] as [number, number])];
      const bounds = L.latLngBounds(pts);
      // metres → degrees (a detached L.circle cannot compute bounds before it is on a map)
      circles.forEach((c) => {
        const dLat = c.radiusM / 111320;
        const dLng = c.radiusM / (111320 * Math.cos((c.lat * Math.PI) / 180));
        bounds.extend([c.lat - dLat, c.lng - dLng]);
        bounds.extend([c.lat + dLat, c.lng + dLng]);
      });
      if (bounds.isValid()) { map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 }); fitted.current = true; }
    }
  }, [markers, circles, zoom, fit]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.flyTo([focus.lat, focus.lng], focus.zoom ?? 17, { duration: 0.8 });
    const id = focus.key;
    const t = window.setTimeout(() => markerById.current[id]?.openPopup(), 900);
    return () => window.clearTimeout(t);
  }, [focus]);

  return (
    <div>
      <style>{`@keyframes pcpulse{0%{box-shadow:0 0 0 0 rgba(220,38,38,.55)}70%{box-shadow:0 0 0 12px rgba(220,38,38,0)}100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}}`}</style>
      <div ref={ref} style={{ height, width: '100%' }} className="z-0 rounded-2xl border border-brand-900/20" role="application" aria-label={label} />
    </div>
  );
}
