package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.ActivityLogService;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/admin/activity-logs")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ActivityLogController {
    private final ActivityLogService activityLogService;

    @GetMapping
    public ResponseEntity<Page<ActivityLog>> getAllLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityLogService.getAllLogs(pageable));
    }

    @GetMapping("/filter")
    public ResponseEntity<Page<ActivityLog>> getLogsWithFilters(
            @RequestParam(required = false) String staffName,
            @RequestParam(required = false) ActivityLog.ActionType action,
            @RequestParam(required = false) ActivityLog.ModuleType module,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityLogService.getLogsWithFilters(
                staffName, action, module, startDate, endDate, pageable));
    }

    @GetMapping("/staff/{staffId}")
    public ResponseEntity<Page<ActivityLog>> getLogsByStaff(
            @PathVariable Long staffId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityLogService.getLogsByStaff(staffId, pageable));
    }

    @GetMapping("/action/{action}")
    public ResponseEntity<Page<ActivityLog>> getLogsByAction(
            @PathVariable ActivityLog.ActionType action,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityLogService.getLogsByAction(action, pageable));
    }

    @GetMapping("/module/{module}")
    public ResponseEntity<Page<ActivityLog>> getLogsByModule(
            @PathVariable ActivityLog.ModuleType module,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityLogService.getLogsByModule(module, pageable));
    }

    @GetMapping("/date-range")
    public ResponseEntity<Page<ActivityLog>> getLogsByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityLogService.getLogsByDateRange(startDate, endDate, pageable));
    }

    @GetMapping("/entity/{entityId}")
    public ResponseEntity<?> getEntityLogs(
            @PathVariable Long entityId,
            @RequestParam ActivityLog.ModuleType module) {
        return ResponseEntity.ok(activityLogService.getEntityLogs(entityId, module));
    }

    @GetMapping("/action-types")
    public ResponseEntity<?> getActionTypes() {
        return ResponseEntity.ok(ActivityLog.ActionType.values());
    }

    @GetMapping("/modules")
    public ResponseEntity<?> getModules() {
        return ResponseEntity.ok(ActivityLog.ModuleType.values());
    }
}

