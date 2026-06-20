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
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminUserDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.UserFilterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.AdminUserService;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_STAFF')")
public class AdminUserController {
    private final AdminUserService userService;

    @PostMapping("/filter")
    public ResponseEntity<Page<AdminUserDTO>> getUsers(
            @RequestBody(required = false) UserFilterRequest filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        if (filter == null) filter = new UserFilterRequest();
        return ResponseEntity.ok(userService.getAllUsers(filter, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminUserDTO> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PutMapping("/{id}/toggle-status")
    public ResponseEntity<?> toggleStatus(@PathVariable Long id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (id.equals(userDetails.getId())) {
            return ResponseEntity.badRequest().body("Bạn không thể tự khóa tài khoản của chính mình");
        }
        userService.toggleUserStatus(id, userDetails.getUser());
        return ResponseEntity.ok("Thay đổi trạng thái thành công");
    }

    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateRole(
            @PathVariable Long id,
            @RequestParam Long roleId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (id.equals(userDetails.getId())) {
            return ResponseEntity.badRequest().body("Bạn không thể tự hạ quyền (đổi vai trò) của chính mình");
        }
        userService.updateUserRole(id, roleId, userDetails.getUser());
        return ResponseEntity.ok("Cập nhật vai trò thành công");
    }
}
