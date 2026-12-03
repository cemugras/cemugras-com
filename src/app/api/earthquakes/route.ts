import { getEarthquakes, isSource } from "@/lib/earthquakes";

export async function GET(request: Request) {
  const param = new URL(request.url).searchParams.get("source") ?? "afad";

  if (!isSource(param)) {
    return Response.json(
      { error: 'Unknown source. Use "afad" or "kandilli".' },
      { status: 400 },
    );
  }

  const feed = await getEarthquakes(param);

  if (!feed) {
    return Response.json(
      { error: "Earthquake data is not available right now." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(feed, {
    headers: {
      "Cache-Control": "public, max-age=60",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
