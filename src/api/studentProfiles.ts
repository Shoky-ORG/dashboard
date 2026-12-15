import { apiClient } from './client';
import { ApiResponse, StudentProfile, PaginatedResponse, Department, Track } from '@/types/api';
import { allPages, pageOf, normalizePaginatedResponse } from '@/utils/pagination';

export interface GetStudentProfilesQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  department?: Department;
  track?: Track;
}

export const studentProfilesApi = {
  findAllStudentProfiles: async (params?: GetStudentProfilesQueryParams): Promise<PaginatedResponse<StudentProfile>> => {
    const {page = 1, limit = 10} = params || {};
    async function fetchPage(page: number, limit: number) {
      const {data} = await apiClient.get<ApiResponse<StudentProfile[]>>('/student-profiles/findAllStudentProfiles', {params: {page, limit}});
      return normalizePaginatedResponse<StudentProfile>(data.data, data.meta);
    }
    if (!params || (!params.search && !params.department && !params.track)) return fetchPage(page, limit);
    const term = params.search?.trim().toLowerCase() || '';
    const rows = await allPages(p => fetchPage(p, 50));
    return pageOf(rows.filter(row => (!params.department || row.department === params.department) &&
      (!params.track || row.track === params.track) &&
      [row.student_number, row.user?.fullName].some(value => String(value ?? '').toLowerCase().includes(term))), page, limit);
  },
};
