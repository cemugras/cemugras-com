"use client";

import { useEffect, useRef, useState } from "react";
import type { CircleMarker, LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Earthquake } from "@/lib/earthquakes";
import { magnitudeColor, magnitudeRadius } from "@/lib/magnitude";
import { formatDate } from "@/lib/format";

type Props = {
  events: Earthquake[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function EarthquakeMap({ events, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const markersRef = useRef(new Map<string, CircleMarker>());
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled) return;
      leafletRef.current = L;

      const map = L.map(container, {
        center: [39, 35.2],
        zoom: container.clientWidth < 640 ? 5 : 6,
        minZoom: 3,
        scrollWheelZoom: false,
        preferCanvas: true,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        className: "map-tiles-dark",
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      map.on("focus", () => map.scrollWheelZoom.enable());
      map.on("blur", () => map.scrollWheelZoom.disable());

      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      setReady(true);
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const layer = layerRef.current;
    if (!ready || !L || !layer) return;

    layer.clearLayers();
    markersRef.current.clear();

    // Draw smaller events first so larger ones stay on top
    const sorted = [...events].sort((a, b) => a.magnitude - b.magnitude);

    for (const event of sorted) {
      const color = magnitudeColor(event.magnitude);
      const marker = L.circleMarker([event.latitude, event.longitude], {
        radius: magnitudeRadius(event.magnitude),
        color,
        weight: 1,
        fillColor: color,
        fillOpacity: 0.35,
      })
        .bindPopup(popupHtml(event))
        .on("click", () => onSelectRef.current(event.id));

      marker.addTo(layer);
      markersRef.current.set(event.id, marker);
    }
  }, [events, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !selectedId) return;

    const marker = markersRef.current.get(selectedId);
    if (!marker) return;

    marker.openPopup();
    if (!map.getBounds().pad(-0.2).contains(marker.getLatLng())) {
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 7), {
        duration: 0.6,
      });
    }
  }, [selectedId, ready, events]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Map of recent earthquakes"
      className="h-full min-h-80 w-full"
    />
  );
}

function popupHtml(event: Earthquake) {
  return `
    <strong style="color:${magnitudeColor(event.magnitude)}">M ${event.magnitude.toFixed(1)}</strong>
    <span style="color:var(--muted)"> · ${event.depth.toFixed(1)} km deep</span><br>
    ${escapeHtml(event.location)}<br>
    <span style="color:var(--muted)">${formatDate(event.date)}</span>
  `;
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}
