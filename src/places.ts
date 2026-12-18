import places from "./places.json";

export const PLACE_CODES = new Set(Object.keys(places));

export const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isPlaceCode(value: string): boolean {
  return PLACE_CODES.has(value);
}

export function countryFromHeader(raw: string | null): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (code === "XX" || code === "T1") return null;
  return isPlaceCode(code) ? code : null;
}
