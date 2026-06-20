package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Notification;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    Page<Notification> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
    Page<Notification> findByUserIdIsNullOrderByCreatedAtDesc(Pageable pageable);

    long countByUserIdAndIsReadFalse(Long userId);
    long countByUserIdIsNullAndIsReadFalse();

    List<Notification> findByUserIdAndIsReadFalse(Long userId);
    List<Notification> findByUserIdIsNullAndIsReadFalse();
}
