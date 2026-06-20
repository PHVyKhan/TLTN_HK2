package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "promotional_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PromotionalSetting {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "discount_percent", nullable = false)
    private Double discountPercent;

    @Column(name = "target_type", nullable = false)
    private String targetType = "ALL";

    @Column(name = "target_id")
    private Long targetId;

    @Column(name = "start_date")
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "updated_by")
    private Long updatedBy;

    @Column(name = "is_deleted")
    private Boolean isDeleted = false;

    @Column(name = "priority")
    private Integer priority = 0;

    @Column(name = "quantity_limit")
    private Integer quantityLimit;

    @Column(name = "badge_text")
    private String badgeText;

    @Column(name = "badge_color")
    private String badgeColor;

    @PreUpdate
    @PrePersist
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
