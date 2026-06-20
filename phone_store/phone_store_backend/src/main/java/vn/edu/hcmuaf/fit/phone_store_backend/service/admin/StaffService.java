package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.StaffDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.StaffRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Role;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.RoleRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class StaffService {
    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;

    public Page<StaffDTO> getAllStaff(String keyword, Pageable pageable) {
        return userRepo.filterStaff(keyword, pageable).map(this::convertToDTO);
    }

    public Page<StaffDTO> getDeletedStaff(String keyword, Pageable pageable) {
        return userRepo.filterDeletedStaff(keyword, pageable).map(this::convertToDTO);
    }

    @Transactional
    public void restoreStaff(Long id, User staff) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));
        if (user.getDeletedAt() != null &&
                user.getDeletedAt().isBefore(LocalDateTime.now().minusDays(7))) {
            throw new RuntimeException("Không thể khôi phục: nhân viên đã bị xóa quá 7 ngày");
        }
        user.setDeleted(false);
        user.setDeletedAt(null);
        userRepo.save(user);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.USER_UPDATE, ActivityLog.ModuleType.STAFF,
                    user.getId(), user.getEmail(), "Khôi phục tài khoản nhân viên: " + user.getEmail(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log STAFF_RESTORE: " + e.getMessage());
        }
    }

    @Transactional
    public StaffDTO createStaff(StaffRequest request, User staff) {
        if (userRepo.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email đã tồn tại");
        }
        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setEnabled(true);
        user.setCreatedAt(LocalDateTime.now());
        Role role = roleRepo.findById(request.getRoleId())
                .orElseThrow(() -> new RuntimeException("Vai trò không tồn tại"));
        user.setRole(role);
        User saved = userRepo.save(user);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.USER_CREATE, ActivityLog.ModuleType.STAFF,
                    saved.getId(), saved.getEmail(), "Tạo tài khoản nhân viên mới: " + saved.getEmail(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log STAFF_CREATE: " + e.getMessage());
        }

        return convertToDTO(saved);
    }

    @Transactional
    public StaffDTO updateStaff(Long id, StaffRequest request, User staff) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));

        if (id.equals(staff.getId()) && request.getRoleId() != null && !request.getRoleId().equals(user.getRole().getId())) {
            throw new RuntimeException("Bạn không thể tự đổi vai trò (hạ quyền) của chính mình");
        }

        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getRoleId() != null) {
            Role role = roleRepo.findById(request.getRoleId())
                    .orElseThrow(() -> new RuntimeException("Vai trò không tồn tại"));
            if (!role.getId().equals(user.getRole() != null ? user.getRole().getId() : null)) {
                user.setRole(role);
                user.setRoleChangedAt(java.time.LocalDateTime.now());
            } else {
                user.setRole(role);
            }
        }
        User saved = userRepo.save(user);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.USER_UPDATE, ActivityLog.ModuleType.STAFF,
                    saved.getId(), saved.getEmail(), "Cập nhật tài khoản nhân viên: " + saved.getEmail(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log STAFF_UPDATE: " + e.getMessage());
        }

        return convertToDTO(saved);
    }

    @Transactional
    public void toggleStaffStatus(Long id, User staff) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));
        user.setEnabled(!user.isEnabled());
        userRepo.save(user);

        try {
            String statusDesc = user.isEnabled() ? "Kích hoạt" : "Khóa";
            activityLogService.recordActivity(staff, ActivityLog.ActionType.USER_UPDATE, ActivityLog.ModuleType.STAFF,
                    user.getId(), user.getEmail(), statusDesc + " tài khoản nhân viên: " + user.getEmail(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log STAFF_TOGGLE: " + e.getMessage());
        }
    }

    @Transactional
    public void deleteStaff(Long id, User staff) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));
        user.setDeleted(true);
        user.setDeletedAt(LocalDateTime.now());
        userRepo.save(user);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.USER_DELETE, ActivityLog.ModuleType.STAFF,
                    user.getId(), user.getEmail(), "Xóa tài khoản nhân viên: " + user.getEmail(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log STAFF_DELETE: " + e.getMessage());
        }
    }

    public List<Role> getAllRoles() {
        return roleRepo.findAll();
    }

    private StaffDTO convertToDTO(User u) {
        StaffDTO dto = new StaffDTO();
        dto.setId(u.getId());
        dto.setEmail(u.getEmail());
        dto.setFullName(u.getFullName());
        dto.setPhone(u.getPhone());
        dto.setEnabled(u.isEnabled());
        dto.setRoleId(u.getRole() != null ? u.getRole().getId() : null);
        dto.setRoleName(u.getRole() != null ? u.getRole().getName() : null);
        dto.setCreatedAt(u.getCreatedAt());
        dto.setDeletedAt(u.getDeletedAt());
        return dto;
    }
}
