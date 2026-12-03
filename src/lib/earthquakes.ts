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

export const sources = {
  afad: "AFAD",
  kandilli: "Kandilli",
} as const;

export type Source = keyof typeof sources;

export type EarthquakeFeed = {
  source: Source;
  updatedAt: string;
  events: Earthquake[];
};

export function isSource(value: unknown): value is Source {
  return typeof value === "string" && value in sources;
}

const DAYS = 7;
const CACHE_TTL = 60_000;

const cache = new Map<Source, { feed: EarthquakeFeed; expires: number }>();

const loaders: Record<Source, () => Promise<Earthquake[] | null>> = {
  afad: fromAfad,
  kandilli: async () => (await fromKoeri()) ?? (await fromKandilliApi()),
};

export async function getEarthquakes(
  source: Source,
): Promise<EarthquakeFeed | null> {
  const cached = cache.get(source);
  if (cached && cached.expires > Date.now()) return cached.feed;

  const events = await loaders[source]();
  if (!events) return cached?.feed ?? null;

  const feed: EarthquakeFeed = {
    source,
    updatedAt: new Date().toISOString(),
    events: events.filter(isValid).sort((a, b) => b.date.localeCompare(a.date)),
  };
  cache.set(source, { feed, expires: Date.now() + CACHE_TTL });
  return feed;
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

async function fromAfad(): Promise<Earthquake[] | null> {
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

    return data.map((e) => ({
      id: `afad-${e.eventID}`,
      location: e.location,
      latitude: Number(e.latitude),
      longitude: Number(e.longitude),
      depth: Number(e.depth),
      magnitude: Number(e.magnitude),
      type: e.type,
      // AFAD reports times in UTC
      date: `${e.date}Z`,
    }));
  } catch {
    return null;
  }
}

// Kandilli Observatory publishes its latest 500 events as a plain text list
const koeriLine =
  /^(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}:\d{2}:\d{2})\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+(.+?)(?:\s{2,}\S.*)?$/;

async function fromKoeri(): Promise<Earthquake[] | null> {
  try {
    const res = await fetch("http://www.koeri.boun.edu.tr/scripts/lst0.asp", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;

    const text = new TextDecoder("windows-1254").decode(
      await res.arrayBuffer(),
    );

    const events: Earthquake[] = [];
    for (const line of text.split(/\r?\n/)) {
      const m = koeriLine.exec(line.trim());
      if (!m) continue;

      const [, year, month, day, time, lat, lon, depth, md, ml, mw, place] = m;
      const magnitudes = [
        { type: "ML", value: ml },
        { type: "MW", value: mw },
        { type: "MD", value: md },
      ];
      const best = magnitudes.find((x) => Number(x.value) > 0);
      if (!best) continue;

      events.push({
        id: `kandilli-${year}${month}${day}${time.replaceAll(":", "")}-${lat}-${lon}`,
        location: titleCase(place.trim()),
        latitude: Number(lat),
        longitude: Number(lon),
        depth: Number(depth),
        magnitude: Number(best.value),
        type: best.type,
        // Kandilli reports times in Turkey time (UTC+3)
        date: new Date(`${year}-${month}-${day}T${time}+03:00`).toISOString(),
      });
    }

    return events.length > 0 ? events : null;
  } catch {
    return null;
  }
}

type KandilliApiResponse = {
  result: {
    earthquake_id: string;
    title: string;
    mag: number;
    depth: number;
    geojson: { coordinates: [number, number] };
    date_time: string;
  }[];
};

async function fromKandilliApi(): Promise<Earthquake[] | null> {
  try {
    const res = await fetch(
      "https://api.orhanaydogdu.com.tr/deprem/kandilli/live?limit=100",
      { cache: "no-store", signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return null;

    const data = (await res.json()) as KandilliApiResponse;
    if (!Array.isArray(data.result)) return null;

    return data.result.map((e) => ({
      id: `kandilli-${e.earthquake_id}`,
      location: titleCase(e.title),
      latitude: e.geojson.coordinates[1],
      longitude: e.geojson.coordinates[0],
      depth: e.depth,
      magnitude: e.mag,
      type: null,
      date: new Date(`${e.date_time.replace(" ", "T")}+03:00`).toISOString(),
    }));
  } catch {
    return null;
  }
}

function titleCase(value: string) {
  return value
    .replaceAll("İ", "I")
    .toLocaleLowerCase("en")
    .replace(/(^|[\s(\-/])(\p{L})/gu, (_, sep: string, ch: string) =>
      sep + ch.toLocaleUpperCase("en"),
    );
}

function isValid(e: Earthquake) {
  return (
    Number.isFinite(e.latitude) &&
    Number.isFinite(e.longitude) &&
    Number.isFinite(e.magnitude) &&
    !Number.isNaN(Date.parse(e.date))
  );
}
