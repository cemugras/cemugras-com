"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "@/lib/where-am-i/maps";
import type { Player, RoundResult } from "@/lib/where-am-i/game";

type Leaflet = typeof import("leaflet");

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Creates a dark Leaflet map in the container and keeps its size in sync */
function useLeafletMap(
  center: [number, number],
  zoom: number,
): {
  containerRef: RefObject<HTMLDivElement | null>;
  map: { L: Leaflet; map: LeafletMap; layer: LayerGroup } | null;
} {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef({ center, zoom });
  const [map, setMap] = useState<{ L: Leaflet; map: LeafletMap; layer: LayerGroup } | null>(
    null,
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let instance: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled) return;
      instance = L.map(container, {
        center: viewRef.current.center,
        zoom: viewRef.current.zoom,
        minZoom: 1,
        worldCopyJump: true,
      });
      L.tileLayer(TILE_URL, {
        maxZoom: 19,
        className: "map-tiles-dark",
        attribution: ATTRIBUTION,
      }).addTo(instance);

      observer = new ResizeObserver(() => instance?.invalidateSize());
      observer.observe(container);
      setMap({ L, map: instance, layer: L.layerGroup().addTo(instance) });
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
      instance?.remove();
    };
  }, []);

  return { containerRef, map };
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

function pinIcon(L: Leaflet, color: string, label?: string) {
  const safeColor = /^#[0-9a-f]{6}$/i.test(color) ? color : "#8b929c";
  return L.divIcon({
    className: "",
    html: `<span class="guess-pin" style="background:${safeColor}">${escapeHtml(label ?? "")}</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function flagIcon(L: Leaflet) {
  return L.divIcon({
    className: "",
    html: '<span class="map-pin"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

type GuessMapProps = {
  center: [number, number];
  zoom: number;
  color: string;
  pick: LatLng | null;
  disabled: boolean;
  onPick: (position: LatLng) => void;
};

/** Map that players click to place their guess */
export function GuessMap({ center, zoom, color, pick, disabled, onPick }: GuessMapProps) {
  const { containerRef, map } = useLeafletMap(center, zoom);
  const onPickRef = useRef(onPick);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    onPickRef.current = onPick;
    disabledRef.current = disabled;
  }, [onPick, disabled]);

  useEffect(() => {
    if (!map) return;
    const handler = (event: import("leaflet").LeafletMouseEvent) => {
      if (disabledRef.current) return;
      const { lat, lng } = event.latlng.wrap();
      onPickRef.current({ lat, lng });
    };
    map.map.on("click", handler);
    return () => {
      map.map.off("click", handler);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;
    map.layer.clearLayers();
    if (pick) {
      map.L.marker([pick.lat, pick.lng], { icon: pinIcon(map.L, color) }).addTo(map.layer);
    }
  }, [map, pick, color]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Map to place your guess. Click where you think the photo was taken."
      className={`h-full w-full ${disabled ? "" : "cursor-crosshair"}`}
    />
  );
}

type ResultMapProps = {
  result: RoundResult;
  players: Player[];
};

/** Shows the real location and everyone's guesses after a round */
export function ResultMap({ result, players }: ResultMapProps) {
  const { containerRef, map } = useLeafletMap(
    [result.location.lat, result.location.lng],
    4,
  );

  useEffect(() => {
    if (!map) return;
    const { L, layer } = map;
    layer.clearLayers();

    const answer = L.latLng(result.location.lat, result.location.lng);
    const points = [answer];

    for (const guess of result.guesses) {
      if (!guess.position) continue;
      const player = players.find((p) => p.id === guess.playerId);
      const color = player?.color ?? "#8b929c";
      const position = L.latLng(guess.position.lat, guess.position.lng);
      points.push(position);

      L.polyline([position, answer], {
        color,
        weight: 2,
        opacity: 0.8,
        dashArray: "6 6",
      }).addTo(layer);
      L.marker(position, {
        icon: pinIcon(L, color, player?.name.charAt(0).toUpperCase()),
        title: player?.name,
      }).addTo(layer);
    }

    L.marker(answer, { icon: flagIcon(L), title: "Actual location", zIndexOffset: 1000 }).addTo(
      layer,
    );

    if (points.length > 1) {
      map.map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 14 });
    } else {
      map.map.setView(answer, 12);
    }
  }, [map, result, players]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Map showing the actual location and the guesses"
      className="h-full w-full"
    />
  );
}
