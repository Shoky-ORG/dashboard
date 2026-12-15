import { apiClient } from './client';
import { ApiResponse, Material, MaterialType } from '@/types/api';
import { normalizeArrayResponse } from '@/utils/pagination';

export interface CreateMaterialParams {
  title: string;
  material_type: MaterialType;
  storage_url?: string;
  reference_title?: string;
  reference_author?: string;
  reference_edition?: string;
  reference_link?: string;
  is_visible?: boolean;
  file?: File | null;
}

export interface UpdateMaterialParams {
  title?: string;
  material_type?: MaterialType;
  storage_url?: string;
  reference_title?: string;
  reference_author?: string;
  reference_edition?: string;
  reference_link?: string;
  is_visible?: boolean;
}

export const materialsApi = {
  getMaterials: async (courseId: number, chapterId: number): Promise<Material[]> => {
    const res = await apiClient.get<ApiResponse<any>>(
      `/courses/${courseId}/chapters/${chapterId}/materials`,
    );
    return normalizeArrayResponse<Material>(res.data.data);
  },

  getMaterialById: async (courseId: number, chapterId: number, id: number): Promise<Material> => {
    const res = await apiClient.get<ApiResponse<Material>>(
      `/courses/${courseId}/chapters/${chapterId}/materials/${id}`,
    );
    return res.data?.data || (res.data as any);
  },

  createMaterial: async (
    courseId: number,
    chapterId: number,
    params: CreateMaterialParams,
  ): Promise<Material> => {
    const formData = new FormData();
    formData.append('title', params.title.trim());
    formData.append('material_type', params.material_type);

    if (params.storage_url?.trim()) formData.append('storage_url', params.storage_url.trim());
    if (params.reference_title?.trim()) formData.append('reference_title', params.reference_title.trim());
    if (params.reference_author?.trim()) formData.append('reference_author', params.reference_author.trim());
    if (params.reference_edition?.trim()) formData.append('reference_edition', params.reference_edition.trim());
    if (params.reference_link?.trim()) formData.append('reference_link', params.reference_link.trim());

    // Note: Backend ValidationPipe has enableImplicitConversion: true, so empty string becomes false and 'true' becomes true
    if (params.is_visible !== undefined) {
      formData.append('is_visible', params.is_visible ? 'true' : '');
    }

    if (params.file) {
      formData.append('file', params.file);
    }

    const res = await apiClient.post<ApiResponse<Material>>(
      `/courses/${courseId}/chapters/${chapterId}/materials`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return res.data?.data || (res.data as any);
  },

  updateMaterial: async (
    courseId: number,
    chapterId: number,
    id: number,
    params: UpdateMaterialParams,
  ): Promise<Material> => {
    const payload: Record<string, unknown> = {};
    if (params.title !== undefined) payload.title = params.title.trim();
    if (params.material_type !== undefined) payload.material_type = params.material_type;
    if (params.storage_url !== undefined) payload.storage_url = params.storage_url.trim() || undefined;
    if (params.reference_title !== undefined) payload.reference_title = params.reference_title.trim();
    if (params.reference_author !== undefined) payload.reference_author = params.reference_author.trim();
    if (params.reference_edition !== undefined) payload.reference_edition = params.reference_edition.trim();
    if (params.reference_link !== undefined) payload.reference_link = params.reference_link.trim();
    if (params.is_visible !== undefined) payload.is_visible = params.is_visible;

    const res = await apiClient.patch<ApiResponse<Material>>(
      `/courses/${courseId}/chapters/${chapterId}/materials/${id}`,
      payload,
    );
    return res.data?.data || (res.data as any);
  },

  deleteMaterial: async (courseId: number, chapterId: number, id: number): Promise<void> => {
    await apiClient.delete(`/courses/${courseId}/chapters/${chapterId}/materials/${id}`);
  },
};
