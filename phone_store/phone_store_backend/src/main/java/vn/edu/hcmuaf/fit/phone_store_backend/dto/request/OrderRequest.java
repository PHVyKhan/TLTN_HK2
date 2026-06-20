package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

import java.util.List;

@Data
public class OrderRequest {
    private Long userId;
    private String fullName;
    private String phone;
    private String address;
    private Double subtotal;
    private Long voucherId;
    private Long shippingVoucherId;
    private Double shippingDiscountAmount;
    private String paymentMethod;
    private String provinceId;
    private String districtId;
    private String wardCode;
    private Integer totalWeight;
    private List<OrderItemRequest> items;
    private Boolean usePoints = false;
}