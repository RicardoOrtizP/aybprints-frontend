export const formatMoney = (cents: number): string =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    (cents ?? 0) / 100,
  );

export const pesosToCents = (pesos: number | undefined | null): number =>
  Math.round((pesos ?? 0) * 100);

export const centsToPesos = (cents: number): number => (cents ?? 0) / 100;

const dateFmt = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeZone: "America/Mexico_City",
});

const dateTimeFmt = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Mexico_City",
});

export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
};

export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : dateTimeFmt.format(d);
};

/** 'YYYY-MM-DD' en America/Mexico_City, para inputs type="date" y query params. */
export const toInputDate = (d: Date): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  return parts; // en-CA ya da YYYY-MM-DD
};

export const daysAgoInputDate = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toInputDate(d);
};

export const todayInputDate = (): string => toInputDate(new Date());

/** ¿La fecha prevista ya pasó y la orden sigue abierta? */
export const isOverdue = (expected: string | null | undefined): boolean => {
  if (!expected) return false;
  const due = new Date(expected);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date(toInputDate(new Date()));
  return due < today;
};

/** Envelope de paginación offset del backend: { data, page, limit, total, totalPages }. */
export interface Page<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** Normaliza: el backend puede devolver el envelope o un arreglo directo. */
export const unwrapPage = <T>(raw: unknown): Page<T> => {
  if (Array.isArray(raw)) {
    return {
      data: raw as T[],
      page: 1,
      limit: raw.length,
      total: raw.length,
      totalPages: 1,
    };
  }
  const p = raw as Page<T>;
  return {
    data: Array.isArray(p?.data) ? p.data : [],
    page: p?.page ?? 1,
    limit: p?.limit ?? 20,
    total: p?.total ?? (Array.isArray(p?.data) ? p.data.length : 0),
    totalPages: p?.totalPages ?? 1,
  };
};

export const getInitials = (fullName?: string | null): string => {
  if (!fullName) return "";
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
};

export const formatDateOnly = (value: string): string => {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
};
