export const cashKeys = {
  all: ["cash"] as const,
  current: () => [...cashKeys.all, `current`] as const,
  sessions: (
    from?: string,
    to?: string,
    closingType?: string,
    page?: number,
    limit?: number,
  ) =>
    [
      ...cashKeys.all,
      "sessions",
      from ?? "",
      to ?? "",
      closingType ?? "",
      page ?? 1,
      limit ?? 10,
    ] as const,
  session: (id: string) => [...cashKeys.all, "session", id] as const,
  stats: (from?: string, to?: string, closingType?: string) =>
    [
      ...cashKeys.all,
      "stats",
      from ?? "",
      to ?? "",
      closingType ?? "",
    ] as const,
};
