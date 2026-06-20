package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import lombok.Data;

@Data
public class ReviewDTO {
    private Long id;
    private Long userId;
    private String userName;
    private Long orderId;
    private Long productId;
    private Integer rating;
    private String comment;
    private String createdAt;
    private String reply;
    private String repliedBy;
    private String repliedAt;
    private Boolean approved;
    private String productName;
}
