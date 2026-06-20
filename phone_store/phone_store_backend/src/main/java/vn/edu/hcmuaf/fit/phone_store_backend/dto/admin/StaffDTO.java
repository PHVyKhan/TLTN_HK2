package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class StaffDTO {
    private Long id;
    private String email;
    private String fullName;
    private String phone;
    private boolean enabled;
    private Long roleId;
    private String roleName;
    private LocalDateTime createdAt;
    private LocalDateTime deletedAt;
}
