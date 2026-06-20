import React from 'react';
import { useNotification } from '../context/NotificationContext';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import '../styles/NotificationContainer.css';

const iconMap = {
  success: <FiCheckCircle />,
  error: <FiAlertCircle />,
  info: <FiInfo />,
  warning: <FiAlertCircle />,
};

const NotificationContainer: React.FC = () => {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className="notification-container">
      {notifications.map(({ id, type, message, action }) => (
        <div key={id} className={`notification notification--${type}`}>
          <span className="notification__icon">{iconMap[type]}</span>
          <div className="notification__content">
            <span className="notification__message">{message}</span>
            {action && (
              <button
                className="notification__action"
                onClick={() => {
                  action.onClick();
                  removeNotification(id);
                }}
              >
                {action.label}
              </button>
            )}
          </div>
          <button className="notification__close" onClick={() => removeNotification(id)}>
            <FiX />
          </button>
        </div>
      ))}
    </div>
  );
};

export default NotificationContainer;