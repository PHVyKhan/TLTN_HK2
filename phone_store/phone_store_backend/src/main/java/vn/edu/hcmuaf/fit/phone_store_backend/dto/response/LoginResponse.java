package vn.edu.hcmuaf.fit.phone_store_backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class LoginResponse {
    private String email;
    private String role;
    private String fullName;
    private Long id;
}