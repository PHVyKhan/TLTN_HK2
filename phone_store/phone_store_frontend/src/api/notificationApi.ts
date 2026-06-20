import axiosClient from '../utils/axiosClient';

export interface AppNotification {
  id: number;
  userId: number | null;
  title: string;
  message: string;
  type: string;
  relatedId: number | null;
  isRead: boolean;
  createdAt: string;
}

export const notificationApi = {
  getUserNotifications: (page = 0, size = 10) => {
    return axiosClient.get(`/notifications?page=${page}&size=${size}`);
  },
  getAdminNotifications: (page = 0, size = 10) => {
    return axiosClient.get(`/admin/notifications?page=${page}&size=${size}`);
  },
  getUserUnreadCount: () => {
    return axiosClient.get('/notifications/unread-count');
  },
  getAdminUnreadCount: () => {
    return axiosClient.get('/admin/notifications/unread-count');
  },
  markUserAsRead: (id: number) => {
    return axiosClient.put(`/notifications/${id}/read`);
  },
  markAdminAsRead: (id: number) => {
    return axiosClient.put(`/admin/notifications/${id}/read`);
  },
  markAllUserAsRead: () => {
    return axiosClient.put('/notifications/read-all');
  },
  markAllAdminAsRead: () => {
    return axiosClient.put('/admin/notifications/read-all');
  }
};
