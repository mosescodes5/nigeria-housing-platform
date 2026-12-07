export function parsePage(value: string | string[] | undefined, pageSize: number) {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  const page = Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
  return { page, skip: (page - 1) * pageSize, take: pageSize };
}
