import { api } from './http';

export interface UserNotification {
  notificationId: number;
  workflowId: number;
  notificationType: string;
  title: string;
  message: string;
  company: 'GESTETNER' | 'FINTECH';
  division: string;
  read: boolean;
  createdAt: string;
}

export const getNotifications = async () =>
  (await api.get<UserNotification[]>('/api/notifications')).data;

export const markNotificationRead = async (notificationId: number) =>
  (await api.patch<UserNotification>(`/api/notifications/${notificationId}/read`)).data;

export const markAllNotificationsRead = async () => {
  await api.patch('/api/notifications/read-all');
};
