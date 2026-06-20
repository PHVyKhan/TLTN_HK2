package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class ReturnRequest {
    private Long orderId;
    private String reason;
    private String returnEvidenceUrl;
    private String refundAccountName;
    private String refundPhone;
    private String refundBankName;
    private String refundAccountNumber;
}
