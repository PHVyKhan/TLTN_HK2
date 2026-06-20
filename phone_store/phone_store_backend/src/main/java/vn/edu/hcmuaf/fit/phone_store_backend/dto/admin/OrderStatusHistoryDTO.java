package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class OrderStatusHistoryDTO {
    private Long id;
    private String staffName;
    private String fromStatus;
    private String toStatus;
    private String note;
    private LocalDateTime createdAt;
}

