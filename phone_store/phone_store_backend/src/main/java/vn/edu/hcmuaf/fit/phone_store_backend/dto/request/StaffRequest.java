package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class StaffRequest {
    private String email;
    private String password;
    private String fullName;
    private String phone;
    private Long roleId;
}