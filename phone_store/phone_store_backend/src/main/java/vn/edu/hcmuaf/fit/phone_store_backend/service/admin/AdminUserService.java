package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminUserDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.UserFilterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Role;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.RoleRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;

import java.util.HashMap;
import java.util.Map;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminUserService {
    private final UserRepository userRepo;
    private final OrderRepository orderRepo;
    private final RoleRepository roleRepo;
    private final ActivityLogService activityLogService;

    public Page<AdminUserDTO> getAllUsers(UserFilterRequest filter, Pageable pageable) {
        return userRepo.filterUsers(filter, pageable)
                .map(this::convertToDTO);
    }

    public AdminUserDTO getUserById(Long id) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Người dùng không tồn tại"));
        return convertToDTO(user);
    }

    @Transactional
    public void toggleUserStatus(Long id, User staff) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Người dùng không tồn tại"));
        user.setEnabled(!user.isEnabled());
        userRepo.save(user);

        activityLogService.recordActivity(staff,
                user.isEnabled() ? ActivityLog.ActionType.USER_UPDATE : ActivityLog.ActionType.USER_DELETE,
                ActivityLog.ModuleType.USER, id, user.getEmail(),
                (user.isEnabled() ? "Kích hoạt" : "Khóa") + " tài khoản người dùng", null, null, null, null);
    }

    @Transactional
    public void updateUserRole(Long id, Long roleId, User staff) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Người dùng không tồn tại"));
        Role newRole = roleRepo.findById(roleId)
                .orElseThrow(() -> new RuntimeException("Vai trò không tồn tại"));
        String oldRole = user.getRole() != null ? user.getRole().getName() : "None";
        user.setRole(newRole);
        user.setRoleChangedAt(java.time.LocalDateTime.now());
        userRepo.save(user);

        activityLogService.recordActivity(staff, ActivityLog.ActionType.USER_UPDATE, ActivityLog.ModuleType.USER,
                id, user.getEmail(), "Cập nhật vai trò người dùng từ " + oldRole + " sang " + newRole.getName(),
                oldRole, newRole.getName(), null, null);
    }

    public Map<String, Object> getUserStats(Long userId) {
        Map<String, Object> stats = new HashMap<>();
        Long totalOrders = orderRepo.countByUserId(userId);
        stats.put("totalOrders", totalOrders);
        Double totalSpent = orderRepo.sumTotalByUserIdAndStatus(userId, "DELIVERED");
        stats.put("totalSpent", totalSpent != null ? totalSpent : 0.0);
        return stats;
    }

    private AdminUserDTO convertToDTO(User u) {
        AdminUserDTO dto = new AdminUserDTO();
        dto.setId(u.getId());
        dto.setEmail(u.getEmail());
        dto.setFullName(u.getFullName());
        dto.setPhone(u.getPhone());
        dto.setAddress(u.getAddress());
        dto.setGender(u.getGender());
        dto.setBirthDate(u.getBirthDate());
        dto.setEnabled(u.isEnabled());
        dto.setRoleName(u.getRole() != null ? u.getRole().getName() : "USER");
        dto.setCreatedAt(u.getCreatedAt());

        Map<String, Object> stats = getUserStats(u.getId());
        dto.setTotalOrders((Long) stats.get("totalOrders"));
        dto.setTotalSpent((Double) stats.get("totalSpent"));
        return dto;
    }
}
