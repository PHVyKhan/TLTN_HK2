package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;
import lombok.Data;

@Data
public class ReviewRequest {
    private Long orderId;
    private Long productId;
    private Integer rating;
    private String comment;
}