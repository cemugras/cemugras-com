import { getVisitorInfo } from "@/lib/visitor";

export async function GET() {
  const info = await getVisitorInfo();

  return Response.json(info, {
    headers: {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
