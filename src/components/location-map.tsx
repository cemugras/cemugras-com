"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type Props = {
  latitude: number;
  longitude: number;
  label: string;
};

export function LocationMap({ latitude, longitude, label }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: import("leaflet").Map | undefined;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled) return;

      map = L.map(container, {
        center: [latitude, longitude],
        zoom: 9,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        className: "map-tiles-dark",
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      L.circle([latitude, longitude], {
        radius: 12000,
        color: "#7ee0b5",
        weight: 1,
        fillColor: "#7ee0b5",
        fillOpacity: 0.08,
      }).addTo(map);

      L.marker([latitude, longitude], {
        icon: L.divIcon({
          className: "",
          html: '<span class="map-pin"></span>',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
        title: label,
      }).addTo(map);
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [latitude, longitude, label]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Map showing approximate location: ${label}`}
      className="h-full min-h-72 w-full"
    />
  );
}
