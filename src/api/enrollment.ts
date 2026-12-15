import { apiClient } from './client';
import { ApiResponse, PaginatedResponse } from '@/types/api';
import { normalizePaginatedResponse } from '@/utils/pagination';

export interface EnrollmentRow { id: number; enrolled_at: string; student: { id: number; fullName: string; email: string; username: string } }

export interface GetCourseStudentsQueryParams {
  page?: number;
  limit?: number;
}

export const enrollmentApi = {
  getCourseStudents: async (courseId: number, params?: GetCourseStudentsQueryParams): Promise<PaginatedResponse<EnrollmentRow>> => {
    // Note singular path /course/:id/students as documented in API audit report
    const res = await apiClient.get<ApiResponse<any>>(`/course/${courseId}/students`, { params });
    return normalizePaginatedResponse<EnrollmentRow>(res.data.data, res.data.meta);
  },
};
