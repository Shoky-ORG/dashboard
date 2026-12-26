import { apiClient } from './client';
import { ApiResponse, Course, PaginatedResponse, Department } from '@/types/api';
import { allPages, pageOf, normalizePaginatedResponse } from '@/utils/pagination';

export interface GetCoursesQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  department?: Department;
  academic_year?: number;
  semester?: number;
  is_active?: boolean;
}

export interface CreateCourseParams {
  code: string;
  title_ar: string;
  title_en?: string;
  department: Department;
  credit_hours: number;
  academic_year: number;
  semester: number;
  description?: string;
  is_active?: boolean;
}

export interface UpdateCourseParams {
  code?: string;
  title_ar?: string;
  title_en?: string;
  department?: Department;
  credit_hours?: number;
  academic_year?: number;
  semester?: number;
  description?: string;
  is_active?: boolean;
}

export const coursesApi = {
  getCourses: async (params?: GetCoursesQueryParams): Promise<PaginatedResponse<Course>> => {
    const { page = 1, limit = 10 } = params || {};
    async function fetchPage(p: number, lim: number) {
      const { data } = await apiClient.get<ApiResponse<Course[]>>('/courses', { params: { page: p, limit: lim } });
      return normalizePaginatedResponse<Course>(data.data, data.meta);
    }

    const hasClientFilter =
      Boolean(params?.search?.trim()) ||
      Boolean(params?.department) ||
      params?.academic_year !== undefined ||
      params?.semester !== undefined ||
      params?.is_active !== undefined;

    if (!hasClientFilter) return fetchPage(page, limit);

    const term = params?.search?.trim().toLowerCase() || '';
    const rows = await allPages((p) => fetchPage(p, 50));
    const filtered = rows.filter((row) => {
      if (params?.department && row.department !== params.department) return false;
      if (params?.academic_year !== undefined && row.academic_year !== params.academic_year) return false;
      if (params?.semester !== undefined && row.semester !== params.semester) return false;
      if (params?.is_active !== undefined && (row.is_active !== false) !== params.is_active) return false;
      if (term) {
        return [row.code, row.title_ar, row.title_en].some((value) =>
          value?.toLowerCase().includes(term),
        );
      }
      return true;
    });

    return pageOf(filtered, page, limit);
  },

  getCourseById: async (id: number): Promise<Course> => {
    const res = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return res.data.data;
  },

  createCourse: async (params: CreateCourseParams): Promise<Course> => {
    const res = await apiClient.post<ApiResponse<Course>>('/courses', params);
    return res.data.data;
  },

  updateCourse: async (id: number, params: UpdateCourseParams): Promise<Course> => {
    const res = await apiClient.patch<ApiResponse<Course>>(`/courses/${id}`, params);
    return res.data.data;
  },

  deleteCourse: async (id: number, force = false): Promise<any> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/courses/${id}`, {
      params: force ? { force: true } : undefined,
    });
    return res.data.data;
  },
};
