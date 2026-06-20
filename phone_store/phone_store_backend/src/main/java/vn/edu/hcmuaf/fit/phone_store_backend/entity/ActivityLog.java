package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "activity_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne
    @JoinColumn(name = "staff_id")
    private User staff;

    @Column(nullable = false)
    private String staffName;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private ActionType action;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private ModuleType module;

    private Long entityId;
    private String entityCode;
    private String description;

    @Column(columnDefinition = "LONGTEXT")
    private String oldValue;

    @Column(columnDefinition = "LONGTEXT")
    private String newValue;

    private String ipAddress;
    private String userAgent;

    @Column(nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    public enum ActionType {
        ORDER_STATUS_CHANGE("Cập nhật trạng thái đơn hàng"),
        ORDER_CANCEL("Hủy đơn hàng"),
        ORDER_DELETE("Xóa đơn hàng"),
        VOUCHER_CREATE("Tạo voucher"),
        VOUCHER_UPDATE("Cập nhật voucher"),
        VOUCHER_DELETE("Xóa voucher"),
        PRODUCT_CREATE("Tạo sản phẩm"),
        PRODUCT_UPDATE("Cập nhật sản phẩm"),
        PRODUCT_DELETE("Xóa sản phẩm"),
        PRODUCT_VARIANT_UPDATE("Cập nhật biến thể sản phẩm"),
        USER_CREATE("Tạo người dùng"),
        USER_UPDATE("Cập nhật người dùng"),
        USER_DELETE("Xóa người dùng"),
        REVIEW_REPLY("Trả lời đánh giá"),
        REVIEW_HIDE("Ẩn đánh giá"),
        REVIEW_UNHIDE("Hiện đánh giá"),
        REVIEW_DELETE("Xóa đánh giá"),
        REVIEW_RESTORE("Khôi phục đánh giá"),
        REVIEW_APPROVE("Duyệt đánh giá");

        private final String description;

        ActionType(String description) {
            this.description = description;
        }

        public String getDescription() {
            return description;
        }
    }

    public enum ModuleType {
        ORDER("Đơn hàng"),
        VOUCHER("Voucher"),
        PRODUCT("Sản phẩm"),
        USER("Người dùng"),
        REVIEW("Đánh giá"),
        STAFF("Nhân viên");

        private final String label;

        ModuleType(String label) {
            this.label = label;
        }

        public String getLabel() {
            return label;
        }
    }
}
