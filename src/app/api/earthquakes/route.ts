import { getEarthquakes } from "@/lib/earthquakes";

export async function GET() {
  const feed = await getEarthquakes();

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
