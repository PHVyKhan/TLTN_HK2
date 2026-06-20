package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;

import java.time.LocalDateTime;
import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    Page<ActivityLog> findByOrderByCreatedAtDesc(Pageable pageable);

    Page<ActivityLog> findByStaffIdOrderByCreatedAtDesc(Long staffId, Pageable pageable);

    Page<ActivityLog> findByActionOrderByCreatedAtDesc(ActivityLog.ActionType action, Pageable pageable);

    Page<ActivityLog> findByModuleOrderByCreatedAtDesc(ActivityLog.ModuleType module, Pageable pageable);

    @Query("SELECT a FROM ActivityLog a WHERE a.createdAt >= :startDate AND a.createdAt <= :endDate ORDER BY a.createdAt DESC")
    Page<ActivityLog> findByDateRange(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable);

    @Query("SELECT a FROM ActivityLog a WHERE " +
            "(:staffName IS NULL OR LOWER(a.staffName) LIKE LOWER(CONCAT('%', :staffName, '%'))) AND " +
            "(:action IS NULL OR a.action = :action) AND " +
            "(:module IS NULL OR a.module = :module) AND " +
            "(:startDate IS NULL OR a.createdAt >= :startDate) AND " +
            "(:endDate IS NULL OR a.createdAt <= :endDate) " +
            "ORDER BY a.createdAt DESC")
    Page<ActivityLog> findWithFilters(
            @Param("staffName") String staffName,
            @Param("action") ActivityLog.ActionType action,
            @Param("module") ActivityLog.ModuleType module,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable);

    @Query("SELECT a FROM ActivityLog a WHERE a.entityId = :entityId AND a.module = :module ORDER BY a.createdAt DESC")
    List<ActivityLog> findLogsForEntity(
            @Param("entityId") Long entityId,
            @Param("module") ActivityLog.ModuleType module);

    @Query("SELECT COUNT(a) FROM ActivityLog a WHERE a.staff.id = :staffId AND a.createdAt >= :startDate AND a.createdAt <= :endDate")
    Long countByStaffIdAndDateRange(
            @Param("staffId") Long staffId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);
}
