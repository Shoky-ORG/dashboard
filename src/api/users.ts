import { apiClient } from './client';
import { ApiResponse, User, PaginatedResponse, Department, RoleEnum } from '@/types/api';
import { normalizePaginatedResponse } from '@/utils/pagination';

export interface GetUsersQueryParams {
  page?: number;
  limit?: number;
  roleId?: number;
  department?: Department;
  search?: string;
}

export interface UpdateUserParams {
  fullName?: string;
  email?: string;
  department?: Department;
  roleId?: number;
  isActive?: boolean;
}

export interface UpdateProfileParams {
  fullName: string;
}

export interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface BulkDeleteStudentsResult {
  message: string;
  deletedCount?: number;
}

export interface AssignableTa {
  id: number;
  fullName: string;
  email: string;
  department?: Department;
}

export const usersApi = {
  // Doctors cannot list all users; this returns active TAs only (name/email)
  // so they can pick a TA by name instead of typing a numeric user ID.
  listTas: async (): Promise<AssignableTa[]> => {
    const { data } = await apiClient.get<ApiResponse<AssignableTa[]>>('/users/tas');
    return data.data ?? [];
  },

  listRoles: async () => {
    const { data } = await apiClient.get<ApiResponse<{ id: number; name: RoleEnum }[]>>('/users/roles');
    return data.data;
  },

  getUsers: async (params?: GetUsersQueryParams): Promise<PaginatedResponse<User>> => {
    const res = await apiClient.get<ApiResponse<any>>('/users', { params });
    return normalizePaginatedResponse<User>(res.data.data, res.data.meta);
  },

  getProfile: async (): Promise<User> => {
    const res = await apiClient.get<ApiResponse<User>>('/users/profile');
    return res.data.data;
  },

  updateProfile: async (params: UpdateProfileParams): Promise<{ message: string }> => {
    const res = await apiClient.patch<ApiResponse<{ message: string }>>('/users/profile', params);
    return res.data.data ?? { message: res.data.message };
  },

  deleteStudents: async (department?: Department): Promise<BulkDeleteStudentsResult> => {
    const res = await apiClient.delete<ApiResponse<BulkDeleteStudentsResult>>('/users/students/all', {
      params: { department },
    });
    return {
      message: res.data.message,
      deletedCount: res.data.data?.deletedCount,
    };
  },

  changePassword: async (params: ChangePasswordParams): Promise<void> => {
    await apiClient.patch('/users/change-password', {
      currentPassword: params.currentPassword,
      newPassword: params.newPassword,
      confirmNewPassword: params.confirmPassword,
    });
  },

  getUserById: async (id: number): Promise<User> => {
    const res = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
    return res.data.data;
  },

  updateUser: async (id: number, params: UpdateUserParams): Promise<{ message: string }> => {
    const res = await apiClient.patch<ApiResponse<{ message: string }>>(`/users/${id}`, params);
    return res.data.data ?? { message: res.data.message };
  },

  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`/users/${id}`);
  },
};
