package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PromotionalSettingRequest {
    @NotNull(message = "Phần trăm giảm giá không được để trống")
    private Double discountPercent;

    private String targetType;
    private Long targetId;
    private java.time.LocalDateTime startDate;
    private java.time.LocalDateTime endDate;

    @NotNull(message = "Vui lòng chọn kích hoạt hay không")
    private Boolean isActive;

    private String description;

    private Integer priority;
    private Integer quantityLimit;
    private String badgeText;
    private String badgeColor;
}
