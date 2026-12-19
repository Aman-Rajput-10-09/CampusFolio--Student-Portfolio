export const BATCH_OPTIONS = [
  "2026-30",
  "2025-29",
  "2024-28",
  "2023-27",
  "2022-26",
  "2026-28",
  "2025-27",
];

export function formatBatch(batch?: string | null, yearOfStudy?: number | null): string {
  if (batch && batch.trim()) return `Batch ${batch.trim()}`;
  if (yearOfStudy) return `Year ${yearOfStudy}`;
  return "";
}
