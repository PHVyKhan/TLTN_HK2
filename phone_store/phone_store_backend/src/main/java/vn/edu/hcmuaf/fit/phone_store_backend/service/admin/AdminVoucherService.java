package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminVoucherDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.VoucherRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.*;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.*;

import java.time.LocalDateTime;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminVoucherService {
    private final VoucherRepository voucherRepo;
    private final BrandRepository brandRepo;
    private final CategoryRepository categoryRepo;
    private final ActivityLogService activityLogService;
    private final UserVoucherRepository userVoucherRepo;
    private final vn.edu.hcmuaf.fit.phone_store_backend.service.NotificationService notificationService;
    private final UserRepository userRepository;

    @Transactional
    public void hardDeleteVoucher(Long id, User staff) {
        Voucher voucher = voucherRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));

        userVoucherRepo.deleteByVoucherId(id);
        voucherRepo.delete(voucher);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.VOUCHER_DELETE,
                    ActivityLog.ModuleType.VOUCHER,
                    voucher.getId(), voucher.getCode(), "Xóa vĩnh viễn voucher khỏi hệ thống", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log VOUCHER_HARD_DELETE: " + e.getMessage());
        }
    }

    public Page<AdminVoucherDTO> getAllVouchers(String code, String applicationType, Boolean isPublic,
            Pageable pageable) {
        return voucherRepo.filterVouchers(code, applicationType, false, isPublic, pageable)
                .map(this::convertToDTO);
    }

    public Page<AdminVoucherDTO> getDeletedVouchers(String code, String applicationType, Boolean isPublic,
            Pageable pageable) {
        return voucherRepo.filterVouchers(code, applicationType, true, isPublic, pageable)
                .map(this::convertToDTO);
    }

    public AdminVoucherDTO getVoucherById(Long id) {
        Voucher v = voucherRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        return convertToDTO(v);
    }

    @Transactional
    public AdminVoucherDTO createVoucher(VoucherRequest request, User staff) {
        Voucher voucher = new Voucher();
        mapRequestToVoucher(request, voucher);
        voucher.setUsed(0);
        voucher.setDeleted(false);
        Voucher saved = voucherRepo.save(voucher);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.VOUCHER_CREATE,
                    ActivityLog.ModuleType.VOUCHER,
                    saved.getId(), saved.getCode(), "Tạo voucher mới: " + saved.getName(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log VOUCHER_CREATE: " + e.getMessage());
        }

        if (Boolean.TRUE.equals(saved.getIsPublic())) {
            try {
                java.util.List<Long> userIds = userRepository.findAllActiveUserIds();
                String message = "Khuyến mãi mới: " + saved.getName() + " (Mã: " + saved.getCode() + "). Nhanh tay sử dụng ngay!";
                notificationService.broadcastNotification(userIds, "Voucher Khuyến Mãi Mới \uD83C\uDF89", message, "PROMOTION", saved.getId());
            } catch (Exception e) {
                System.err.println("Failed to broadcast promotion notification: " + e.getMessage());
            }
        }

        return convertToDTO(saved);
    }

    @Transactional
    public AdminVoucherDTO updateVoucher(Long id, VoucherRequest request, User staff) {
        Voucher voucher = voucherRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        mapRequestToVoucher(request, voucher);
        Voucher saved = voucherRepo.save(voucher);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.VOUCHER_UPDATE,
                    ActivityLog.ModuleType.VOUCHER,
                    saved.getId(), saved.getCode(), "Cập nhật voucher: " + saved.getName(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log VOUCHER_UPDATE: " + e.getMessage());
        }

        return convertToDTO(saved);
    }

    @Transactional
    public void deleteVoucher(Long id, User staff) {
        Voucher voucher = voucherRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        voucher.setDeleted(true);
        voucher.setDeletedAt(LocalDateTime.now());
        voucherRepo.save(voucher);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.VOUCHER_DELETE,
                    ActivityLog.ModuleType.VOUCHER,
                    voucher.getId(), voucher.getCode(), "Vô hiệu hóa voucher", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log VOUCHER_DELETE: " + e.getMessage());
        }
    }

    @Transactional
    public void restoreVoucher(Long id, User staff) {
        Voucher voucher = voucherRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        if (voucher.getDeletedAt() != null &&
                voucher.getDeletedAt().isBefore(LocalDateTime.now().minusDays(7))) {
            throw new RuntimeException("Không thể khôi phục: voucher đã bị xóa quá 7 ngày");
        }
        voucher.setDeleted(false);
        voucher.setDeletedAt(null);
        voucherRepo.save(voucher);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.VOUCHER_UPDATE,
                    ActivityLog.ModuleType.VOUCHER,
                    voucher.getId(), voucher.getCode(), "Khôi phục voucher", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log VOUCHER_RESTORE: " + e.getMessage());
        }
    }

    private void mapRequestToVoucher(VoucherRequest req, Voucher v) {
        v.setCode(req.getCode() != null ? req.getCode().toUpperCase().trim() : null);
        v.setName(req.getName());
        v.setDiscount(req.getDiscount());
        v.setDiscountType(req.getDiscountType());
        v.setMinOrder(req.getMinOrder());
        v.setMaxDiscount(req.getMaxDiscount());
        v.setQuantity(req.getQuantity());
        v.setStartDate(req.getStartDate());
        v.setEndDate(req.getEndDate());
        v.setStatus(req.getStatus() != null ? req.getStatus() : true);
        v.setIsPublic(req.getIsPublic() != null ? req.getIsPublic() : true);
        v.setApplicationType(req.getApplicationType() != null ? req.getApplicationType() : "ORDER");
        v.setScope(req.getScope() != null ? req.getScope() : "ALL");
        v.setTargetId(req.getTargetId());
        v.setTargetType(req.getTargetType());

        if ("FREE_SHIP".equals(req.getApplicationType())) {
            v.setVoucherType("FREE_SHIP");
        } else if ("PRODUCT".equals(req.getApplicationType())) {
            v.setVoucherType("BRAND".equals(req.getTargetType()) ? "BRAND" : "CATEGORY");
        } else {
            v.setVoucherType("GENERAL");
        }
    }

    private AdminVoucherDTO convertToDTO(Voucher v) {
        AdminVoucherDTO dto = new AdminVoucherDTO();
        dto.setId(v.getId());
        dto.setCode(v.getCode());
        dto.setName(v.getName());
        dto.setDiscount(v.getDiscount());
        dto.setDiscountType(v.getDiscountType());
        dto.setMinOrder(v.getMinOrder());
        dto.setMaxDiscount(v.getMaxDiscount());
        dto.setQuantity(v.getQuantity());
        dto.setUsed(v.getUsed());
        dto.setStartDate(v.getStartDate());
        dto.setEndDate(v.getEndDate());
        dto.setStatus(v.getStatus());
        dto.setIsPublic(v.getIsPublic());
        dto.setApplicationType(v.getApplicationType());
        dto.setScope(v.getScope());
        dto.setTargetId(v.getTargetId());
        dto.setTargetType(v.getTargetType());
        dto.setDeletedAt(v.getDeletedAt());

        if (v.getTargetId() != null) {
            if ("BRAND".equals(v.getTargetType())) {
                brandRepo.findById(v.getTargetId()).ifPresent(b -> dto.setTargetName(b.getName()));
            } else if ("CATEGORY".equals(v.getTargetType())) {
                categoryRepo.findById(v.getTargetId()).ifPresent(c -> dto.setTargetName(c.getName()));
            }
        }
        return dto;
    }
}
