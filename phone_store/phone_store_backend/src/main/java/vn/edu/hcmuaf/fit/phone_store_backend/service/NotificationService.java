package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Notification;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.NotificationRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {
    private final NotificationRepository notificationRepository;

    @Transactional
    public Notification createNotification(Long userId, String title, String message, String type, Long relatedId) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRelatedId(relatedId);
        return notificationRepository.save(notification);
    }

    public Page<Notification> getUserNotifications(Long userId, Pageable pageable) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public Page<Notification> getAdminNotifications(Pageable pageable) {
        return notificationRepository.findByUserIdIsNullOrderByCreatedAtDesc(pageable);
    }

    public long getUnreadCount(Long userId) {
        if (userId == null) {
            return notificationRepository.countByUserIdIsNullAndIsReadFalse();
        }
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Thông báo không tồn tại"));

        if (userId == null && notification.getUserId() != null) {
            throw new RuntimeException("Không có quyền");
        }
        if (userId != null && !userId.equals(notification.getUserId())) {
            throw new RuntimeException("Không có quyền");
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> unread;
        if (userId == null) {
            unread = notificationRepository.findByUserIdIsNullAndIsReadFalse();
        } else {
            unread = notificationRepository.findByUserIdAndIsReadFalse(userId);
        }
        for (Notification n : unread) {
            n.setIsRead(true);
        }
        notificationRepository.saveAll(unread);
    }

    @Transactional
    public void broadcastNotification(List<Long> userIds, String title, String message, String type, Long relatedId) {
        if (userIds == null || userIds.isEmpty()) return;
        List<Notification> notifications = userIds.stream().map(userId -> {
            Notification n = new Notification();
            n.setUserId(userId);
            n.setTitle(title);
            n.setMessage(message);
            n.setType(type);
            n.setRelatedId(relatedId);
            return n;
        }).toList();
        notificationRepository.saveAll(notifications);
    }
}
