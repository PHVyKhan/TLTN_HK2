package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class ReviewFilterRequest {
    private Long productId;
    private Integer rating;
    private Boolean hidden;
    private String keyword;
}