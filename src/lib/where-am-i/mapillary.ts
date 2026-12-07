import type { GameMap, LatLng } from "./maps";

export type StreetImage = LatLng & { imageId: string; isPano: boolean };

type ImagesResponse = {
  data?: {
    id: string;
    is_pano?: boolean;
    computed_geometry?: { coordinates: [number, number] };
    geometry?: { coordinates: [number, number] };
  }[];
};

/** Half the side of the search box in degrees; Mapillary allows < 0.01 deg² */
const BOX = 0.045;
/** How far from a seed the search box may move, in degrees */
const JITTER = 0.12;
/** Searches sent at the same time; the first one that finds an image wins */
const PARALLEL = 5;
const ROUNDS = 3;
/** Rounds that only accept 360° panoramas before ordinary photos are allowed */
const PANO_ONLY_ROUNDS = 2;

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

async function search(
  center: LatLng,
  token: string,
  panoOnly: boolean,
  signal?: AbortSignal,
): Promise<StreetImage | null> {
  const bbox = [
    center.lng - BOX,
    center.lat - BOX,
    center.lng + BOX,
    center.lat + BOX,
  ]
    .map((n) => n.toFixed(5))
    .join(",");

  const params = new URLSearchParams({
    access_token: token,
    fields: "id,is_pano,computed_geometry,geometry",
    bbox,
    limit: "40",
  });
  if (panoOnly) params.set("is_pano", "true");

  const res = await fetch(`https://graph.mapillary.com/images?${params}`, {
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("The Mapillary access token was rejected.");
  }
  // Mapillary answers sparse areas with an error, so treat it as "nothing here"
  if (!res.ok) return null;

  const body = (await res.json()) as ImagesResponse;
  const images = (body.data ?? []).filter(
    (image) => image.computed_geometry ?? image.geometry,
  );
  if (images.length === 0) return null;

  const image = pick(images);
  const [lng, lat] = (image.computed_geometry ?? image.geometry)!.coordinates;
  return { imageId: image.id, lat, lng, isPano: image.is_pano === true };
}

function randomCenter(map: GameMap): LatLng {
  const [lat, lng] = pick(map.seeds);
  return {
    lat: lat + (Math.random() * 2 - 1) * JITTER,
    lng: lng + (Math.random() * 2 - 1) * JITTER,
  };
}

/** Finds a random street-level image on the given map */
export async function findRandomImage(
  map: GameMap,
  token: string,
  signal?: AbortSignal,
): Promise<StreetImage> {
  if (!token) throw new Error("Mapillary access token is missing.");

  for (let round = 0; round < ROUNDS; round++) {
    const panoOnly = round < PANO_ONLY_ROUNDS;
    const searches = Array.from({ length: PARALLEL }, () =>
      search(randomCenter(map), token, panoOnly, signal).then((image) => {
        if (!image) throw new Error("empty");
        return image;
      }),
    );
    try {
      return await Promise.any(searches);
    } catch (error) {
      // A rejected token fails every search the same way
      const errors = error instanceof AggregateError ? error.errors : [error];
      const fatal = errors.find((e) => e instanceof Error && e.message !== "empty");
      if (fatal) throw fatal;
    }
  }

  throw new Error("Couldn't find a street image. Please try again.");
}
