package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class UserFilterRequest {
    private String keyword;
    private Boolean enabled;
    private String role;
}