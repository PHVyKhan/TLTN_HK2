package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.service.OrderService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VNPayService;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class VNPayController {

    private final VNPayService vnPayService;
    private final OrderService orderService;

    @GetMapping("/vnpay-callback")
    public ResponseEntity<?> vnpayCallback(HttpServletRequest request) {
        Map<String, String> fields = new HashMap<>();
        request.getParameterMap().forEach((k, v) -> fields.put(k, v[0]));

        String secureHash = fields.remove("vnp_SecureHash");
        fields.remove("vnp_SecureHashType");

        boolean valid = vnPayService.validateSignature(fields, secureHash);

        String status = "error";
        String orderCode = fields.get("vnp_OrderInfo");

        if (valid) {
            String responseCode = fields.get("vnp_ResponseCode");
            String transactionId = fields.get("vnp_TransactionNo");
            String payDate = fields.get("vnp_PayDate");
            if ("00".equals(responseCode)) {
                status = "success";
                orderService.updatePaymentStatus(orderCode, "PAID", transactionId, payDate);
            } else {
                status = "failed";
            }
        }

        String redirectUrl = "http://localhost:5173/payment-result?status=" + status + "&orderCode=" + orderCode;
        return ResponseEntity.status(302).header("Location", redirectUrl).build();
    }
}