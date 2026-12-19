import { countryFromHeader } from "@/src/places";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const country = countryFromHeader(request.headers.get("x-vercel-ip-country"));
  return Response.json(
    { country },
    {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
