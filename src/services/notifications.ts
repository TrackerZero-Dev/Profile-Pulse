export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  message: string;
  type: NotificationType;
  duration?: number;
}

type NotificationListener = (notification: AppNotification) => void;

const listeners = new Set<NotificationListener>();

export const subscribeNotifications = (listener: NotificationListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const notify = (message: string, type: NotificationType = 'info', duration?: number): void => {
  listeners.forEach((listener) => listener({ message, type, duration }));
};
