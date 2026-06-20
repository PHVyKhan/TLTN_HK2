package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
public class Voucher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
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
    @Column(name = "is_public")
    private Boolean isPublic = true;
    private String voucherType;

    private String applicationType;

    private String scope;

    private Long targetId;
    private String targetType;

    private Boolean deleted = false;
    private LocalDateTime deletedAt;

    @Column(name = "required_rank")
    private String requiredRank;

    @Column(name = "max_usage_per_user_per_month")
    private Integer maxUsagePerUserPerMonth;

    @Column(name = "is_rank_voucher", columnDefinition = "BIT DEFAULT 0")
    private Boolean isRankVoucher = false;

    @Version
    private Integer version;
}