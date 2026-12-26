const GA_ID = /^G-[A-Z0-9]{6,}$/;

export function gaMeasurementId(): string {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";
  if (!GA_ID.test(id)) return "";
  if (process.env.VERCEL_ENV !== "production") return "";
  return id;
}

export function gaEnabled(): boolean {
  return Boolean(gaMeasurementId());
}
