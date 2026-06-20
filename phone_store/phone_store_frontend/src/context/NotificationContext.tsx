import React, { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { Notification, NotificationType, NotificationContextValue, ConfirmOptions, NotificationAction } from '../types/notification';
import ConfirmDialog from '../components/ConfirmDialog';

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const showNotification = useCallback(
    (type: NotificationType, message: string, duration: number = 4000, action?: NotificationAction) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      setNotifications((prev) => [...prev, { id, type, message, duration, action }]);
      if (duration > 0) {
        setTimeout(() => removeNotification(id), duration);
      }
    },
    [removeNotification]
  );

  const showConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  const handleConfirmClose = () => {
    setConfirmState(null);
  };

  return (
    <NotificationContext.Provider
      value={{ notifications, showNotification, removeNotification, showConfirm }}
    >
      {children}
      {confirmState && (
        <ConfirmDialog
          {...confirmState}
          onClose={handleConfirmClose}
        />
      )}
    </NotificationContext.Provider>
  );
};

export const useNotification = (): NotificationContextValue => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};