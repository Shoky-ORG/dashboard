import { apiClient } from './client';
import { ApiResponse, Assignment, DeliveryMethod } from '@/types/api';
import { allPages, normalizePaginatedResponse } from '@/utils/pagination';

export interface CreateAssignmentParams {
  title: string;
  description?: string;
  due_date?: string;
  max_grade?: number;
  delivery_method: DeliveryMethod;
  target_group?: string;
  external_form_link?: string;
  meeting_point?: string;
  file?: File | null;
}

export interface UpdateAssignmentParams {
  title?: string;
  description?: string;
  due_date?: string;
  max_grade?: number;
  delivery_method?: DeliveryMethod;
  target_group?: string;
  external_form_link?: string;
  meeting_point?: string;
  file?: File | null;
}

export const assignmentsApi = {
  getAssignments: async (courseId: number): Promise<Assignment[]> => {
    return allPages(async (page) => {
      const { data } = await apiClient.get<ApiResponse<Assignment[]>>(
        `/assignments/courses/${courseId}`,
        { params: { page, limit: 50 } },
      );
      return normalizePaginatedResponse<Assignment>(data.data, data.meta);
    });
  },

  getAssignmentById: async (courseId: number, id: number): Promise<Assignment> => {
    const res = await apiClient.get<ApiResponse<Assignment>>(
      `/assignments/courses/${courseId}/${id}`,
    );
    return res.data?.data || (res.data as any);
  },

  createAssignment: async (
    courseId: number,
    params: CreateAssignmentParams,
  ): Promise<Assignment> => {
    const payload = {
      title: params.title.trim(),
      description: params.description?.trim() || undefined,
      due_date: params.due_date ? new Date(params.due_date).toISOString() : undefined,
      max_grade: params.max_grade,
      delivery_method: params.delivery_method,
      target_group: params.target_group?.trim() || undefined,
      external_form_link: params.external_form_link?.trim() || undefined,
      meeting_point: params.meeting_point?.trim() || undefined,
    };

    if (!params.file) {
      const res = await apiClient.post<ApiResponse<Assignment>>(
        `/assignments/courses/${courseId}/`,
        payload,
      );
      return res.data?.data || (res.data as any);
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined) formData.append(key, String(value));
    });
    formData.append('file', params.file);

    const res = await apiClient.post<ApiResponse<Assignment>>(
      `/assignments/courses/${courseId}/`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return res.data?.data || (res.data as any);
  },

  updateAssignment: async (
    courseId: number,
    id: number,
    params: UpdateAssignmentParams,
  ): Promise<Assignment> => {
    const payload = {
      title: params.title?.trim(),
      description: params.description?.trim(),
      due_date: params.due_date ? new Date(params.due_date).toISOString() : undefined,
      max_grade: params.max_grade,
      delivery_method: params.delivery_method,
      target_group: params.target_group?.trim(),
      external_form_link: params.external_form_link?.trim(),
      meeting_point: params.meeting_point?.trim(),
    };

    if (!params.file) {
      const res = await apiClient.patch<ApiResponse<Assignment>>(
        `/assignments/courses/${courseId}/${id}`,
        payload,
      );
      return res.data?.data || (res.data as any);
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined) formData.append(key, String(value));
    });
    formData.append('file', params.file);

    const res = await apiClient.patch<ApiResponse<Assignment>>(
      `/assignments/courses/${courseId}/${id}`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return res.data?.data || (res.data as any);
  },

  deleteAssignment: async (courseId: number, id: number): Promise<void> => {
    await apiClient.delete(`/assignments/courses/${courseId}/${id}`);
  },
};
