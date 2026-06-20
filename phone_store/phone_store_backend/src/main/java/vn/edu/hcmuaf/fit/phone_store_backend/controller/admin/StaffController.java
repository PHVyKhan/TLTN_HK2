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
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.StaffDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.StaffRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Role;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.StaffService;

import java.util.List;

@RestController
@RequestMapping("/api/admin/staff")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class StaffController {
    private final StaffService staffService;

    @GetMapping
    public ResponseEntity<Page<StaffDTO>> getAllStaff(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(staffService.getAllStaff(keyword, pageable));
    }

    @GetMapping("/deleted")
    public ResponseEntity<Page<StaffDTO>> getDeletedStaff(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(staffService.getDeletedStaff(keyword, pageable));
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<?> restoreStaff(@PathVariable Long id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        try {
            staffService.restoreStaff(id, userDetails.getUser());
            return ResponseEntity.ok("Khôi phục nhân viên thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/roles")
    public ResponseEntity<List<Role>> getRoles() {
        return ResponseEntity.ok(staffService.getAllRoles());
    }

    @PostMapping
    public ResponseEntity<StaffDTO> createStaff(@RequestBody StaffRequest request, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(staffService.createStaff(request, userDetails.getUser()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<StaffDTO> updateStaff(
            @PathVariable Long id,
            @RequestBody StaffRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(staffService.updateStaff(id, request, userDetails.getUser()));
    }

    @PutMapping("/{id}/toggle-status")
    public ResponseEntity<?> toggleStatus(@PathVariable Long id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (id.equals(userDetails.getId())) {
            return ResponseEntity.badRequest().body("Bạn không thể tự khóa tài khoản của chính mình");
        }
        staffService.toggleStaffStatus(id, userDetails.getUser());
        return ResponseEntity.ok("Thay đổi trạng thái thành công");
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteStaff(@PathVariable Long id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (id.equals(userDetails.getId())) {
            return ResponseEntity.badRequest().body("Bạn không thể tự xóa tài khoản của chính mình");
        }
        staffService.deleteStaff(id, userDetails.getUser());
        return ResponseEntity.ok("Xóa nhân viên thành công");
    }
}
