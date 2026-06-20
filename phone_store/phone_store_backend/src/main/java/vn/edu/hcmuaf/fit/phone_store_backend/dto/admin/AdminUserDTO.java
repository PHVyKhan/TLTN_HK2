package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class AdminUserDTO {
    private Long id;
    private String email;
    private String fullName;
    private String phone;
    private String address;
    private String gender;
    private LocalDate birthDate;
    private boolean enabled;
    private String roleName;
    private LocalDateTime createdAt;
    private Long totalOrders;
    private Double totalSpent;
}
