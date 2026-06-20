package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecentOrderDTO {
    private Long id;
    private String orderCode;
    private String customerName;
    private LocalDateTime createdAt;
    private Double total;
    private String orderStatus;
    private String paymentStatus;
}
