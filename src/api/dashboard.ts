import { apiClient } from './client';
import { ApiResponse, Department } from '@/types/api';
import { normalizePaginatedResponse } from '@/utils/pagination';

export interface LatestAnnouncement {
  id: number;
  title: string;
  message: string;
  sent_at: string;
  course_id?: number | null;
  announcement_type?: string | null;
}

export interface DepartmentStats {
  department: Department;
  doctor_count: number;
  ta_count: number;
  student_count: number;
  course_count: number;
  admin_count?: number;
  app_student_count?: number;
  assignment_count?: number;
  material_count?: number;
  last_updated: string;
  last_announcement?: LatestAnnouncement | null;
}

export interface TeachingCourse {
  course_id: number;
  title_ar: string;
  title_en?: string;
  student_count: number;
  ta_count: number;
  assignment_count: number;
  material_count: number;
}

export const dashboardApi = {
  async department(role: 'admin' | 'super_admin', signal?: AbortSignal) {
    const route = role === 'admin' ? 'admin' : 'super-admin';
    const { data } = await apiClient.get<ApiResponse<{ stats: DepartmentStats[] }>>(
      `/dashboard/${route}`,
      { signal },
    );
    return data.data.stats;
  },
  async teaching(page: number, signal?: AbortSignal) {
    const { data } = await apiClient.get<ApiResponse<{ courses: TeachingCourse[] }>>(
      '/dashboard/doctor',
      { params: { page, limit: 10 }, signal },
    );
    return normalizePaginatedResponse<TeachingCourse>(data.data.courses, data.meta);
  },
};
