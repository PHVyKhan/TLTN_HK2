package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class LoginRequest {
    private String email;
    private String password;
}
