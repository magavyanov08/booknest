import { ApiError } from './client';

export interface FieldIssue {
  field: string;
  message: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function fieldIssues(error: unknown): FieldIssue[] {
  if (!(error instanceof ApiError) || error.status !== 422 || !isRecord(error.detail)) return [];
  const detail = error.detail.detail;
  if (!Array.isArray(detail)) return [];
  const items: unknown[] = detail;
  return items.flatMap((item) => {
    if (!isRecord(item) || !Array.isArray(item.loc) || typeof item.msg !== 'string') return [];
    const loc: unknown[] = item.loc;
    const field = loc.at(-1);
    return typeof field === 'string' ? [{ field, message: item.msg }] : [];
  });
}

export function errorText(error: unknown): string | null {
  if (!(error instanceof ApiError) || !isRecord(error.detail)) return null;
  const detail = error.detail.detail;
  return typeof detail === 'string' ? detail : null;
}
