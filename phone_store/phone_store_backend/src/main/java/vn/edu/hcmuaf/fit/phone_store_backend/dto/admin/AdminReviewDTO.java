package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AdminReviewDTO {
    private Long id;
    private Long userId;
    private String userName;
    private Long productId;
    private String productName;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
    private boolean hidden;
    private LocalDateTime deletedAt;

    private String reply;
    private String repliedBy;
    private LocalDateTime repliedAt;
    private boolean approved;
}
