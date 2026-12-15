import { apiClient } from './client';
import { ApiResponse, CourseInstructor, InstructorRole } from '@/types/api';
import { normalizeArrayResponse } from '@/utils/pagination';

export interface AssignInstructorParams {
  userId: number;
  role: InstructorRole;
}

export interface UpdateInstructorParams {
  role: InstructorRole;
}

export const instructorsApi = {
  getInstructors: async (courseId: number): Promise<CourseInstructor[]> => {
    const res = await apiClient.get<ApiResponse<any>>(`/courses/${courseId}/instructors`);
    return normalizeArrayResponse<CourseInstructor>(res.data.data);
  },

  assignInstructor: async (courseId: number, params: AssignInstructorParams): Promise<CourseInstructor> => {
    const res = await apiClient.post<ApiResponse<CourseInstructor>>(`/courses/${courseId}/instructors`, { user_id: params.userId, role_in_course: params.role });
    return res.data.data;
  },

  updateInstructor: async (courseId: number, userId: number, params: UpdateInstructorParams): Promise<CourseInstructor> => {
    const res = await apiClient.patch<ApiResponse<CourseInstructor>>(`/courses/${courseId}/instructors/${userId}`, { role_in_course: params.role });
    return res.data.data;
  },

  removeInstructor: async (courseId: number, userId: number): Promise<void> => {
    await apiClient.delete(`/courses/${courseId}/instructors/${userId}`);
  },
};
