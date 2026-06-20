package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.OrderItemDTO;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class AdminOrderDTO {
    private Long id;
    private String orderCode;
    private String fullName;
    private String phone;
    private Double total;
    private String paymentMethod;
    private String paymentStatus;
    private String orderStatus;
    private LocalDateTime createdAt;
    private List<OrderItemDTO> items;
    private List<OrderStatusHistoryDTO> statusHistory;

    private Boolean returnRequested;
    private String returnReason;
    private LocalDateTime returnRequestedAt;
    private String returnStatus;
    private String returnEvidenceUrl;
    private String refundAccountName;
    private String refundPhone;
    private String refundBankName;
    private String refundAccountNumber;
}

