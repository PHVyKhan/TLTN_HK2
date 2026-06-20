package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.*;

@Service
@RequiredArgsConstructor
public class VNPayService {
    @Value("${vnpay.ipn_url:}")
    private String ipnUrl;

    @Value("${vnpay.tmn_code}")
    private String tmnCode;

    @Value("${vnpay.hash_secret}")
    private String hashSecret;

    @Value("${vnpay.url}")
    private String vnpUrl;

    @Value("${vnpay.return_url}")
    private String returnUrl;

    public String createPaymentUrl(Order order, String ipAddr) {
        try {
            Map<String, String> params = new HashMap<>();
            params.put("vnp_Version", "2.1.0");
            params.put("vnp_Command", "pay");
            params.put("vnp_TmnCode", tmnCode);
            params.put("vnp_Amount", String.valueOf((long)(order.getTotal() * 100)));
            params.put("vnp_CurrCode", "VND");
            params.put("vnp_TxnRef", order.getOrderCode());
            params.put("vnp_OrderInfo", order.getOrderCode());
            params.put("vnp_OrderType", "other");
            params.put("vnp_Locale", "vn");
            params.put("vnp_ReturnUrl", returnUrl);

            if (ipnUrl != null && !ipnUrl.isEmpty()) {
                params.put("vnp_IpnUrl", ipnUrl);
            }

            params.put("vnp_IpAddr", ipAddr);

            SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
            String createDate = formatter.format(new Date());
            params.put("vnp_CreateDate", createDate);

            List<String> fieldNames = new ArrayList<>(params.keySet());
            Collections.sort(fieldNames);

            StringBuilder hashData = new StringBuilder();
            StringBuilder query = new StringBuilder();

            boolean first = true;

            for (String field : fieldNames) {
                String value = params.get(field);
                if (value != null && !value.isEmpty()) {
                    if (!first) {
                        hashData.append("&");
                        query.append("&");
                    }
                    hashData.append(field).append("=")
                            .append(URLEncoder.encode(value, StandardCharsets.UTF_8));
                    query.append(URLEncoder.encode(field, StandardCharsets.UTF_8))
                            .append("=")
                            .append(URLEncoder.encode(value, StandardCharsets.UTF_8));
                    first = false;
                }
            }

            String secureHash = hmacSHA512(hashSecret, hashData.toString());
            query.append("&vnp_SecureHash=").append(secureHash);

            return vnpUrl + "?" + query;

        } catch (Exception e) {
            throw new RuntimeException("Lỗi tạo URL VNPAY", e);
        }
    }

    public boolean validateSignature(Map<String, String> params, String secureHash) {
        Map<String, String> filteredParams = new HashMap<>(params);
        filteredParams.remove("vnp_SecureHash");

        List<String> fieldNames = new ArrayList<>(filteredParams.keySet());
        Collections.sort(fieldNames);

        StringBuilder hashData = new StringBuilder();
        boolean first = true;

        for (String field : fieldNames) {
            String value = filteredParams.get(field);
            if (value != null && !value.isEmpty()) {
                if (!first) hashData.append("&");
                try {
                    hashData.append(field).append("=")
                            .append(URLEncoder.encode(value, StandardCharsets.UTF_8));
                } catch (Exception e) {
                    throw new RuntimeException("Lỗi encode khi tính chữ ký", e);
                }
                first = false;
            }
        }

        String calculated = hmacSHA512(hashSecret, hashData.toString());

        System.out.println("=== VNPAY VALIDATE ===");
        System.out.println("hashData: " + hashData);
        System.out.println("secureHash từ VNPay: " + secureHash);
        System.out.println("calculated: " + calculated);
        System.out.println("======================");

        return calculated.equalsIgnoreCase(secureHash);
    }

    public boolean refund(Order order, String createBy) {
        try {
            if (order.getVnpayTransactionId() == null || order.getVnpayTransactionId().isEmpty()) {
                System.out.println("Không thể hoàn tiền vì thiếu VNPay Transaction ID.");
                return false;
            }

            String refundUrl = "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";

            String requestId = UUID.randomUUID().toString();
            String version = "2.1.0";
            String command = "refund";
            String txnRef = order.getOrderCode();
            String amountStr = String.valueOf((long)(order.getTotal() * 100));
            String transactionType = "02";
            String transactionNo = order.getVnpayTransactionId();

            String transactionDate = order.getVnpayPayDate();
            if (transactionDate == null || transactionDate.isEmpty()) {
                SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
                if (order.getUpdatedAt() != null) {
                    transactionDate = formatter.format(java.sql.Timestamp.valueOf(order.getUpdatedAt()));
                } else if (order.getCreatedAt() != null) {
                    transactionDate = formatter.format(java.sql.Timestamp.valueOf(order.getCreatedAt()));
                } else {
                    transactionDate = formatter.format(new Date());
                }
            }

            SimpleDateFormat formatter = new SimpleDateFormat("yyyyMMddHHmmss");
            String createDate = formatter.format(new Date());

            String orderInfo = "Refund order " + order.getOrderCode();
            String ipAddr = "127.0.0.1";

            String hashData = requestId + "|" + version + "|" + command + "|" + tmnCode + "|" + transactionType + "|" + txnRef + "|" + amountStr + "|" + transactionNo + "|" + transactionDate + "|" + createBy + "|" + createDate + "|" + ipAddr + "|" + orderInfo;
            String secureHash = hmacSHA512(hashSecret, hashData);

            Map<String, Object> body = new HashMap<>();
            body.put("vnp_RequestId", requestId);
            body.put("vnp_Version", version);
            body.put("vnp_Command", command);
            body.put("vnp_TmnCode", tmnCode);
            body.put("vnp_TransactionType", transactionType);
            body.put("vnp_TxnRef", txnRef);
            body.put("vnp_Amount", amountStr);
            body.put("vnp_OrderInfo", orderInfo);
            body.put("vnp_TransactionNo", transactionNo);
            body.put("vnp_TransactionDate", transactionDate);
            body.put("vnp_CreateBy", createBy);
            body.put("vnp_CreateDate", createDate);
            body.put("vnp_IpAddr", ipAddr);
            body.put("vnp_SecureHash", secureHash);

            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(refundUrl, request, Map.class);
            Map<String, Object> responseBody = response.getBody();

            System.out.println("=== VNPAY REFUND RESPONSE ===");
            System.out.println(responseBody);
            System.out.println("=============================");

            if (responseBody != null) {
                String responseCode = (String) responseBody.get("vnp_ResponseCode");
                return "00".equals(responseCode);
            }
            return false;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    private String hmacSHA512(String key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(key.getBytes(), "HmacSHA512"));
            byte[] rawHmac = mac.doFinal(data.getBytes());

            StringBuilder hex = new StringBuilder(2 * rawHmac.length);
            for (byte b : rawHmac) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new RuntimeException("Lỗi mã hóa");
        }
    }
}