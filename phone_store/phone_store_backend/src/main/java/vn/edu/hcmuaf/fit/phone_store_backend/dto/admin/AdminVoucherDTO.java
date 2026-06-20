package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class AdminVoucherDTO {
    private Long id;
    private String code;
    private String name;
    private Double discount;
    private String discountType;
    private Double minOrder;
    private Double maxDiscount;
    private Integer quantity;
    private Integer used;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean status;
    private Boolean isPublic;
    private String applicationType;
    private String scope;
    private Long targetId;
    private String targetType;
    private String targetName;
    private LocalDateTime deletedAt;
}

