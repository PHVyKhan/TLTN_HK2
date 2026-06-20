package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ActivityLogRepository;

import java.time.LocalDateTime;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import jakarta.annotation.PostConstruct;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ActivityLogService {
    private static final Logger log = LoggerFactory.getLogger(ActivityLogService.class);
    private final ActivityLogRepository activityLogRepository;
    private final JdbcTemplate jdbcTemplate;

    @PostConstruct
    public void migrateDatabaseEnumColumns() {
        try {

            jdbcTemplate.execute("ALTER TABLE activity_logs MODIFY COLUMN action VARCHAR(255)");
            jdbcTemplate.execute("ALTER TABLE activity_logs MODIFY COLUMN module VARCHAR(255)");
        } catch (Exception e) {
            log.warn("Could not alter activity_logs columns (they might already be correct): " + e.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public ActivityLog recordActivity(
            User staff,
            ActivityLog.ActionType action,
            ActivityLog.ModuleType module,
            Long entityId,
            String entityCode,
            String description,
            String oldValue,
            String newValue,
            String ipAddress,
            String userAgent) {

        try {
            String displayName = "Không xác định";
            if (staff != null) {
                if (staff.getFullName() != null && !staff.getFullName().trim().isEmpty()) {
                    displayName = staff.getFullName();
                } else {
                    displayName = staff.getEmail();
                }
            }

            ActivityLog log = ActivityLog.builder()
                    .staff(staff)
                    .staffName(displayName)
                    .action(action)
                    .module(module)
                    .entityId(entityId)
                    .entityCode(entityCode)
                    .description(description)
                    .oldValue(oldValue)
                    .newValue(newValue)
                    .ipAddress(ipAddress)
                    .userAgent(userAgent)
                    .createdAt(LocalDateTime.now())
                    .build();

            return activityLogRepository.saveAndFlush(log);
        } catch (Exception e) {
            log.error("Failed to record activity log", e);
            return null;
        }
    }

    public Page<ActivityLog> getAllLogs(Pageable pageable) {
        return activityLogRepository.findByOrderByCreatedAtDesc(pageable);
    }

    public Page<ActivityLog> getLogsWithFilters(
            String staffName,
            ActivityLog.ActionType action,
            ActivityLog.ModuleType module,
            LocalDateTime startDate,
            LocalDateTime endDate,
            Pageable pageable) {

        return activityLogRepository.findWithFilters(staffName, action, module, startDate, endDate, pageable);
    }

    public java.util.List<ActivityLog> getEntityLogs(Long entityId, ActivityLog.ModuleType module) {
        return activityLogRepository.findLogsForEntity(entityId, module);
    }

    public Page<ActivityLog> getLogsByStaff(Long staffId, Pageable pageable) {
        return activityLogRepository.findByStaffIdOrderByCreatedAtDesc(staffId, pageable);
    }

    public Page<ActivityLog> getLogsByAction(ActivityLog.ActionType action, Pageable pageable) {
        return activityLogRepository.findByActionOrderByCreatedAtDesc(action, pageable);
    }

    public Page<ActivityLog> getLogsByModule(ActivityLog.ModuleType module, Pageable pageable) {
        return activityLogRepository.findByModuleOrderByCreatedAtDesc(module, pageable);
    }

    public Page<ActivityLog> getLogsByDateRange(LocalDateTime startDate, LocalDateTime endDate, Pageable pageable) {
        return activityLogRepository.findByDateRange(startDate, endDate, pageable);
    }

    public Long countActivitiesByStaff(Long staffId, LocalDateTime startDate, LocalDateTime endDate) {
        return activityLogRepository.countByStaffIdAndDateRange(staffId, startDate, endDate);
    }
}

