package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminVoucherDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.VoucherRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.AdminVoucherService;

@RestController
@RequestMapping("/api/admin/vouchers")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SALES_STAFF')")
public class AdminVoucherController {
    private final AdminVoucherService voucherService;

    @GetMapping
    public ResponseEntity<Page<AdminVoucherDTO>> getVouchers(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String applicationType,
            @RequestParam(required = false) Boolean isPublic,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(voucherService.getAllVouchers(code, applicationType, isPublic, pageable));
    }

    @GetMapping("/trash")
    public ResponseEntity<Page<AdminVoucherDTO>> getDeletedVouchers(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String applicationType,
            @RequestParam(required = false) Boolean isPublic,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(voucherService.getDeletedVouchers(code, applicationType, isPublic, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminVoucherDTO> getVoucher(@PathVariable Long id) {
        return ResponseEntity.ok(voucherService.getVoucherById(id));
    }

    @PostMapping
    public ResponseEntity<AdminVoucherDTO> createVoucher(@RequestBody VoucherRequest request,
                                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(voucherService.createVoucher(request, userDetails.getUser()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AdminVoucherDTO> updateVoucher(@PathVariable Long id,
                                                         @RequestBody VoucherRequest request,
                                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(voucherService.updateVoucher(id, request, userDetails.getUser()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteVoucher(@PathVariable Long id,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        voucherService.deleteVoucher(id, userDetails.getUser());
        return ResponseEntity.ok("Đã vô hiệu hóa voucher");
    }

    @DeleteMapping("/{id}/hard-delete")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> hardDeleteVoucher(@PathVariable Long id,
                                               @AuthenticationPrincipal UserDetailsImpl userDetails) {
        voucherService.hardDeleteVoucher(id, userDetails.getUser());
        return ResponseEntity.ok("Đã xóa vĩnh viễn voucher khỏi hệ thống");
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<?> restoreVoucher(@PathVariable Long id,
                                            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        try {
            voucherService.restoreVoucher(id, userDetails.getUser());
            return ResponseEntity.ok("Khôi phục voucher thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
