package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "orders")
@Data
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String orderCode;
    private String fullName;
    private String phone;
    private String address;
    private String province;
    private String district;
    private String ward;
    private Double shippingFee;
    private Double subtotal;
    private Double total;
    private Long voucherId;
    private Double discountAmount;
    private Long shippingVoucherId;
    private Double shippingDiscountAmount;
    private String paymentMethod;
    private String paymentStatus;
    private String orderStatus;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime shippedAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime cancelledAt;
    private String cancelReason;
    private LocalDateTime paymentExpiredAt;
    private String vnpayTransactionId;
    private String vnpayPayDate;
    private String provinceName;
    private String districtName;
    private String wardName;
    private Boolean returnRequested = false;
    private String returnReason;
    private LocalDateTime returnRequestedAt;
    private String returnStatus;
    private String previousStatus;

    @Column(columnDefinition = "TEXT")
    private String returnEvidenceUrl;
    private String refundAccountName;
    private String refundPhone;
    private String refundBankName;
    private String refundAccountNumber;

    @org.hibernate.annotations.BatchSize(size = 20)
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<OrderItem> items;

    @Column(name = "points_used", columnDefinition = "INT DEFAULT 0")
    private Integer pointsUsed = 0;

    @Column(name = "points_discount", columnDefinition = "DOUBLE DEFAULT 0.0")
    private Double pointsDiscount = 0.0;
}