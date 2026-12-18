import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/") {
    const q = searchParams.get("lang");
    const header = request.headers.get("accept-language") || "";
    const lang = q === "en" || q === "ja" ? q : header.toLowerCase().startsWith("en") ? "en" : "ja";
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}`;
    url.searchParams.delete("lang");
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
