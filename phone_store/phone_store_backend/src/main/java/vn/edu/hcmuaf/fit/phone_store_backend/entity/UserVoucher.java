package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
public class UserVoucher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private Long voucherId;
    private Boolean isUsed;

    @Column(name = "saved_at")
    private java.time.LocalDateTime savedAt = java.time.LocalDateTime.now();

    @Column(name = "used_at")
    private java.time.LocalDateTime usedAt;

    @Column(name = "monthly_usage_count", columnDefinition = "INT DEFAULT 0")
    private Integer monthlyUsageCount = 0;

    @Column(name = "usage_month")
    private String usageMonth;
}