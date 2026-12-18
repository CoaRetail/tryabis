import { LOCALES, shouldIndex, type Locale } from "@/src/config";
import { renderLp } from "@/src/html";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ lang: string }> },
) {
  const { lang } = await context.params;
  if (!LOCALES.includes(lang as Locale)) {
    return new Response("Not found", { status: 404 });
  }
  const origin = new URL(request.url).origin;
  const host = request.headers.get("host");
  const html = renderLp(lang as Locale, origin, shouldIndex(host));
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
