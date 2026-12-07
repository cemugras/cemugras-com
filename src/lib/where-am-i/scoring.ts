import type { LatLng } from "./maps";

export const MAX_SCORE = 5000;

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance between two points, in km */
export function distanceKm(a: LatLng, b: LatLng) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Points drop exponentially with distance: a perfect guess (within 25 m) is
 * worth 5000, a guess `scaleKm` away about 1840 and one `3 × scaleKm` away
 * about 250.
 */
export function roundScore(distance: number, scaleKm: number) {
  if (distance <= 0.025) return MAX_SCORE;
  return Math.round(MAX_SCORE * Math.exp(-distance / scaleKm));
}

export function formatDistance(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 100) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString("en-US")} km`;
}

export function formatScore(score: number) {
  return score.toLocaleString("en-US");
}
