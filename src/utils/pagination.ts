import { NormalizedPagination, PaginatedResponse } from '@/types/api';

/**
 * Safely extracts arrays from backend API responses.
 * Handles arrays [...], wrapped objects { chapters: [...] }, and indexed objects { "0": {...}, "1": {...} }.
 */
export function normalizeArrayResponse<T>(data: any): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;

  if (typeof data === 'object') {
    if (Array.isArray(data.results)) return data.results;
    if (Array.isArray(data.chapters)) return data.chapters;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.materials)) return data.materials;
    if (Array.isArray(data.assignments)) return data.assignments;
    if (Array.isArray(data.instructors)) return data.instructors;
    if (Array.isArray(data.users)) return data.users;
    if (Array.isArray(data.courses)) return data.courses;
    if (Array.isArray(data.data)) return normalizeArrayResponse<T>(data.data);

    const entries = Object.entries(data);
    if (entries.length && entries.every(([key,value]) => /^\d+$/.test(key) && value !== null && typeof value === 'object')) {
      return Object.values(data) as T[];
    }
  }
  throw new Error('The API returned an unexpected list format.');
}

/**
 * Normalizes backend pagination responses into a unified structure.
 * Handles Format A (Users, Doctor Dashboard) and Format B (Courses, StudentProfiles, Enrollment).
 */
export function normalizePaginatedResponse<T>(data: any, meta?: any): PaginatedResponse<T> {
  const items: T[] = normalizeArrayResponse<T>(data);

  const rawMeta = meta || (data && !Array.isArray(data) ? data : {});

  // Format A: total, page, limit, total_pages
  // Format B: totalItems, itemCount, itemsPerPage, totalPages, currentPage
  const total = rawMeta.total ?? rawMeta.totalItems ?? rawMeta.count ?? items.length;
  const page = rawMeta.page ?? rawMeta.currentPage ?? 1;
  const limit = rawMeta.limit ?? rawMeta.itemsPerPage ?? 10;
  const totalPages = rawMeta.total_pages ?? rawMeta.totalPages ?? (limit > 0 ? Math.ceil(total / limit) : 1);

  const pagination: NormalizedPagination = {
    total: Number(total) || 0,
    page: Number(page) || 1,
    limit: Number(limit) || 10,
    totalPages: Number(totalPages) || 1,
  };

  return {
    items,
    pagination,
  };
}

// Some HTI directories expose only page and limit. Fetch further pages only when
// an operation needs the entire matching set, such as a local directory search.
const MAX_ALL_PAGES = 500;

export async function allPages<T>(fetchPage: (page: number) => Promise<PaginatedResponse<T>>) {
  const first = await fetchPage(1);
  const rows = [...first.items];
  // Guard against a malformed/huge totalPages looping forever.
  const lastPage = Math.min(first.pagination.totalPages, MAX_ALL_PAGES);
  for (let page = 2; page <= lastPage; page++) {
    rows.push(...(await fetchPage(page)).items);
  }
  return rows;
}

export function pageOf<T>(rows: T[], page: number, limit: number): PaginatedResponse<T> {
  return {items: rows.slice((page - 1) * limit, page * limit),
    pagination: {page, limit, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / limit))}};
}
