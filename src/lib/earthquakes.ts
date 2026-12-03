export type Earthquake = {
  id: string;
  location: string;
  latitude: number;
  longitude: number;
  depth: number;
  magnitude: number;
  type: string | null;
  /** ISO 8601 date in UTC */
  date: string;
};

export type EarthquakeFeed = {
  source: "AFAD" | "Kandilli";
  updatedAt: string;
  events: Earthquake[];
};

const DAYS = 7;
const CACHE_TTL = 60_000;

let cache: { feed: EarthquakeFeed; expires: number } | null = null;

export async function getEarthquakes(): Promise<EarthquakeFeed | null> {
  if (cache && cache.expires > Date.now()) return cache.feed;

  const feed = (await fromAfad()) ?? (await fromKandilli());
  if (feed) cache = { feed, expires: Date.now() + CACHE_TTL };

  return feed ?? cache?.feed ?? null;
}

type AfadEvent = {
  eventID: string;
  location: string;
  latitude: string;
  longitude: string;
  depth: string;
  magnitude: string;
  type: string | null;
  date: string;
};

async function fromAfad(): Promise<EarthquakeFeed | null> {
  const end = new Date();
  const start = new Date(end.getTime() - DAYS * 86_400_000);
  const format = (d: Date) => d.toISOString().slice(0, 19);

  const url = new URL(
    "https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter",
  );
  url.searchParams.set("start", format(start));
  url.searchParams.set("end", format(end));
  url.searchParams.set("orderby", "timedesc");
  url.searchParams.set("limit", "5000");

  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as AfadEvent[];
    if (!Array.isArray(data)) return null;

    const events = data
      .map((e) => ({
        id: `afad-${e.eventID}`,
        location: e.location,
        latitude: Number(e.latitude),
        longitude: Number(e.longitude),
        depth: Number(e.depth),
        magnitude: Number(e.magnitude),
        type: e.type,
        date: `${e.date}Z`,
      }))
      .filter(isValid);

    return { source: "AFAD", updatedAt: end.toISOString(), events };
  } catch {
    return null;
  }
}

type KandilliResponse = {
  result: {
    earthquake_id: string;
    title: string;
    mag: number;
    depth: number;
    geojson: { coordinates: [number, number] };
    date_time: string;
  }[];
};

async function fromKandilli(): Promise<EarthquakeFeed | null> {
  try {
    const res = await fetch(
      "https://api.orhanaydogdu.com.tr/deprem/kandilli/live?limit=500",
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return null;

    const data = (await res.json()) as KandilliResponse;
    if (!Array.isArray(data.result)) return null;

    const events = data.result
      .map((e) => ({
        id: `kandilli-${e.earthquake_id}`,
        location: e.title,
        latitude: e.geojson.coordinates[1],
        longitude: e.geojson.coordinates[0],
        depth: e.depth,
        magnitude: e.mag,
        type: null,
        // Kandilli reports times in Turkey time (UTC+3)
        date: new Date(`${e.date_time.replace(" ", "T")}+03:00`).toISOString(),
      }))
      .filter(isValid);

    return { source: "Kandilli", updatedAt: new Date().toISOString(), events };
  } catch {
    return null;
  }
}

function isValid(e: Earthquake) {
  return (
    Number.isFinite(e.latitude) &&
    Number.isFinite(e.longitude) &&
    Number.isFinite(e.magnitude) &&
    !Number.isNaN(Date.parse(e.date))
  );
}
