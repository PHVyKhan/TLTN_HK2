package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminPromotionalSettingDTO {
    private Long id;
    private Double discountPercent;
    private String targetType;
    private Long targetId;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean isActive;
    private String description;
    private LocalDateTime updatedAt;
    private Long updatedBy;
    private String updatedByName;

    private Integer priority;
    private Integer quantityLimit;
    private String badgeText;
    private String badgeColor;
}

