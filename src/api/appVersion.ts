import { apiClient } from './client';
import { ApiResponse, AppVersionInfo } from '@/types/api';

export const appVersionApi = {
  getVersion: async (signal?: AbortSignal): Promise<AppVersionInfo> => {
    const { data } = await apiClient.get<ApiResponse<AppVersionInfo>>('/app/version', { signal });
    return data.data;
  },
};
