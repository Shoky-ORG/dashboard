import { apiClient } from './client';
import { ApiResponse, Notification, NotificationType, NotificationTargetType } from '@/types/api';
import { normalizePaginatedResponse } from '@/utils/pagination';

export interface SendNotificationParams {
  title: string;
  message: string;
  type: NotificationType;
  target_type: NotificationTargetType;
  course_id?: number;
  student_numbers?: string[];
  from_student_number?: number;
  to_student_number?: number;
}

export const notificationsApi = {
  async list(page: number, signal: AbortSignal) {
    const {data} = await apiClient.get<ApiResponse<Notification[]>>('/notifications', {params: {page, limit: 10}, signal});
    return normalizePaginatedResponse<Notification>(data.data, data.meta);
  },
  async latest(signal: AbortSignal) {
    const {data} = await apiClient.get<ApiResponse<Notification | null>>('/notifications/latest', {signal});
    return data.data;
  },
  async sendNotification(params: SendNotificationParams) { await apiClient.post('/notifications', params); },
  async markRead(id: number) { await apiClient.patch(`/notifications/${id}/read`); },
  async markAllRead() { await apiClient.patch('/notifications/read-all'); },
};
