import '../styles/NotificationBell.css';
﻿import React, { useState, useEffect, useRef } from 'react';
import { FiBell, FiCheck, FiPackage, FiEye, FiAlertTriangle } from 'react-icons/fi';
import { HiTicket } from 'react-icons/hi2';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/notificationApi';
import type { AppNotification } from '../api/notificationApi';
import '../styles/NotificationBell.css';

interface NotificationBellProps {
  isAdmin?: boolean;
}

const NotificationBell: React.FC<NotificationBellProps> = ({ isAdmin = false }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const res = isAdmin
        ? await notificationApi.getAdminNotifications(0, 10)
        : await notificationApi.getUserNotifications(0, 10);
      setNotifications(res.data.content || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const res = isAdmin
        ? await notificationApi.getAdminUnreadCount()
        : await notificationApi.getUserUnreadCount();
      setUnreadCount(res.data.count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  useEffect(() => {
    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 60000);
    return () => clearInterval(interval);
  }, [isAdmin]);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, isAdmin]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (isAdmin) {
        await notificationApi.markAdminAsRead(id);
      } else {
        await notificationApi.markUserAsRead(id);
      }
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      if (isAdmin) {
        await notificationApi.markAllAdminAsRead();
      } else {
        await notificationApi.markAllUserAsRead();
      }
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleNotificationClick = (notification: AppNotification) => {
    if (!notification.isRead) {
      if (isAdmin) notificationApi.markAdminAsRead(notification.id);
      else notificationApi.markUserAsRead(notification.id);
      setUnreadCount(Math.max(0, unreadCount - 1));
      setNotifications(notifications.map(n => n.id === notification.id ? { ...n, isRead: true } : n));
    }

    setIsOpen(false);

    if (isAdmin) {
      if (notification.type === 'BEHAVIOR') {

        navigate('/admin/vouchers');
      } else if (notification.type === 'ORDER') {
        navigate('/admin/orders');
      } else if (notification.type === 'LOW_STOCK') {
        navigate('/admin/products');
      }
    } else {
      if (notification.type === 'ORDER') {
        navigate(notification.relatedId ? `/order/${notification.relatedId}` : '/orders');
      } else if (notification.type === 'VOUCHER') {
        navigate('/vouchers');
      }
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <button
        className={isAdmin ? "topbar-icon-btn" : "action-item"}
        onClick={() => setIsOpen(!isOpen)}
        title="Thông báo"
        style={!isAdmin ? { padding: '9px', minWidth: '40px', justifyContent: 'center', borderRadius: '50%' } : {}}
      >
        <FiBell style={!isAdmin ? { fontSize: '20px', margin: 0, color: '#0284c7' } : {}} />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h3 className="notificationbell-auto-10">
              Thông báo
              {unreadCount > 0 && (
                <span className="dropdown-unread-badge">
                  {unreadCount}
                </span>
              )}
            </h3>
            {unreadCount > 0 && (
              <button className="mark-all-btn" onClick={handleMarkAllAsRead}>
                <FiCheck /> Đánh dấu đã đọc tất cả
              </button>
            )}
          </div>
          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">Không có thông báo nào</div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`notification-item ${!notif.isRead ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notif)}
                >
                  <div className="notification-icon">
                    {notif.type === 'ORDER' ? (
                      <FiPackage className="notificationbell-auto-11" />
                    ) : notif.type === 'BEHAVIOR' ? (
                      <FiEye className="notificationbell-auto-12" />
                    ) : notif.type === 'VOUCHER' ? (
                      <HiTicket className="notificationbell-auto-13" />
                    ) : notif.type === 'LOW_STOCK' ? (
                      <FiAlertTriangle className="notificationbell-auto-14" />
                    ) : (
                      <FiBell className="notificationbell-auto-15" />
                    )}
                  </div>
                  <div className="notification-content">
                    <h4 className="notification-title">{notif.title}</h4>
                    <p className="notification-message">{notif.message}</p>
                    <span className="notification-time">
                      {new Date(notif.createdAt).toLocaleString('vi-VN', {
                        hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric'
                      })}
                    </span>
                  </div>
                  {!notif.isRead && (
                    <button
                      className="notification-read-btn"
                      onClick={(e) => handleMarkAsRead(notif.id, e)}
                      title="Đánh dấu đã đọc"
                    >
                      <span className="unread-dot"></span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
