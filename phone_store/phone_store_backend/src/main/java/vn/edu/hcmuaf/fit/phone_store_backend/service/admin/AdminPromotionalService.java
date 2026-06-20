package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminPromotionalSettingDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.PromotionalSettingRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.PromotionalSetting;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.exception.NotFoundException;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.PromotionalSettingRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminPromotionalService {
    private final PromotionalSettingRepository promotionalSettingRepository;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    public Page<AdminPromotionalSettingDTO> getAllPromotionalSettings(Pageable pageable) {
        return promotionalSettingRepository.findAllNotDeleted(pageable)
                .map(this::convertToDTO);
    }

    public Page<AdminPromotionalSettingDTO> getDeletedPromotionalSettings(Pageable pageable) {
        return promotionalSettingRepository.findAllDeleted(pageable)
                .map(this::convertToDTO);
    }

    @Transactional
    public void restorePromotionalSetting(Long id, User staff) {
        PromotionalSetting setting = promotionalSettingRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Cài đặt không tồn tại"));
        setting.setIsDeleted(false);
        promotionalSettingRepository.save(setting);

        activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                id, String.valueOf(id), "Khôi phục cài đặt khuyến mãi: " + setting.getDescription(), null, null, null, null);
    }

    public List<AdminPromotionalSettingDTO> getActivePromotionalSettings() {
        return promotionalSettingRepository.findActivePromotions()
                .stream().map(this::convertToDTO).toList();
    }

    @Transactional
    public AdminPromotionalSettingDTO createPromotionalSetting(PromotionalSettingRequest request, User staff) {
        PromotionalSetting setting = new PromotionalSetting();
        setting.setDiscountPercent(request.getDiscountPercent());
        setting.setIsActive(request.getIsActive());
        setting.setDescription(request.getDescription());
        setting.setTargetType(request.getTargetType() != null ? request.getTargetType() : "ALL");
        setting.setTargetId(request.getTargetId());
        setting.setStartDate(request.getStartDate());
        setting.setEndDate(request.getEndDate());
        setting.setUpdatedBy(staff.getId());
        setting.setUpdatedAt(LocalDateTime.now());
        setting.setPriority(request.getPriority() != null ? request.getPriority() : 0);
        setting.setQuantityLimit(request.getQuantityLimit());
        setting.setBadgeText(request.getBadgeText());
        setting.setBadgeColor(request.getBadgeColor());

        PromotionalSetting saved = promotionalSettingRepository.save(setting);

        activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                saved.getId(), String.valueOf(saved.getId()), "Tạo cài đặt khuyến mãi mới: " + saved.getDescription(), null, null, null, null);

        return convertToDTO(saved);
    }

    @Transactional
    public AdminPromotionalSettingDTO updatePromotionalSetting(Long id, PromotionalSettingRequest request, User staff) {
        PromotionalSetting setting = promotionalSettingRepository.findByIdNotDeleted(id)
                .orElseThrow(() -> new NotFoundException("Cài đặt khuyến mãi không tồn tại"));

        setting.setDiscountPercent(request.getDiscountPercent());
        setting.setIsActive(request.getIsActive());
        setting.setDescription(request.getDescription());
        setting.setTargetType(request.getTargetType() != null ? request.getTargetType() : "ALL");
        setting.setTargetId(request.getTargetId());
        setting.setStartDate(request.getStartDate());
        setting.setEndDate(request.getEndDate());
        setting.setUpdatedBy(staff.getId());
        setting.setUpdatedAt(LocalDateTime.now());
        setting.setPriority(request.getPriority() != null ? request.getPriority() : 0);
        setting.setQuantityLimit(request.getQuantityLimit());
        setting.setBadgeText(request.getBadgeText());
        setting.setBadgeColor(request.getBadgeColor());

        PromotionalSetting updated = promotionalSettingRepository.save(setting);

        activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                updated.getId(), String.valueOf(updated.getId()), "Cập nhật cài đặt khuyến mãi: " + updated.getDescription(), null, null, null, null);

        return convertToDTO(updated);
    }

    @Transactional
    public void deletePromotionalSetting(Long id, User staff) {
        PromotionalSetting setting = promotionalSettingRepository.findByIdNotDeleted(id)
                .orElseThrow(() -> new NotFoundException("Cài đặt khuyến mãi không tồn tại"));
        setting.setIsDeleted(true);
        setting.setIsActive(false);
        promotionalSettingRepository.save(setting);

        activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                id, String.valueOf(id), "Xóa cài đặt khuyến mãi: " + setting.getDescription(), null, null, null, null);
    }

    @Transactional
    public AdminPromotionalSettingDTO activatePromotionalSetting(Long id, User staff) {
        PromotionalSetting setting = promotionalSettingRepository.findByIdNotDeleted(id)
                .orElseThrow(() -> new NotFoundException("Cài đặt khuyến mãi không tồn tại"));

        setting.setIsActive(true);
        setting.setUpdatedBy(staff.getId());
        setting.setUpdatedAt(LocalDateTime.now());

        PromotionalSetting activated = promotionalSettingRepository.save(setting);

        activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                activated.getId(), String.valueOf(activated.getId()), "Kích hoạt cài đặt khuyến mãi: " + activated.getDescription(), null, null, null, null);

        return convertToDTO(activated);
    }

    private AdminPromotionalSettingDTO convertToDTO(PromotionalSetting setting) {
        AdminPromotionalSettingDTO dto = new AdminPromotionalSettingDTO();
        dto.setId(setting.getId());
        dto.setDiscountPercent(setting.getDiscountPercent());
        dto.setTargetType(setting.getTargetType());
        dto.setTargetId(setting.getTargetId());
        dto.setStartDate(setting.getStartDate());
        dto.setEndDate(setting.getEndDate());
        dto.setIsActive(setting.getIsActive());
        dto.setDescription(setting.getDescription());
        dto.setUpdatedAt(setting.getUpdatedAt());
        dto.setUpdatedBy(setting.getUpdatedBy());
        dto.setPriority(setting.getPriority());
        dto.setQuantityLimit(setting.getQuantityLimit());
        dto.setBadgeText(setting.getBadgeText());
        dto.setBadgeColor(setting.getBadgeColor());

        if (setting.getUpdatedBy() != null) {
            userRepository.findById(setting.getUpdatedBy())
                    .ifPresent(user -> dto.setUpdatedByName(user.getFullName()));
        }

        return dto;
    }
}

