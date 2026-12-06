export function makeReceiptFileName(folio: string, issuedAt: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(issuedAt));
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";
  const date = `${part("year")}-${part("month")}-${part("day")}`;
  return `${folio}_${date}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}
