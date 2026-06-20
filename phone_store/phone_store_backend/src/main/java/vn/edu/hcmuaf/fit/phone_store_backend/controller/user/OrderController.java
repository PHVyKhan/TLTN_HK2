package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.OrderRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ReturnRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.OrderService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.RateLimitService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VNPayService;
import vn.edu.hcmuaf.fit.phone_store_backend.util.ClientIpUtils;

import java.util.HashMap;
import java.util.Map;
import org.springframework.web.multipart.MultipartFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;
    private final VNPayService vnPayService;
    private final RateLimitService rateLimitService;

    @PostMapping("/create")
    public ResponseEntity<?> createOrder(@RequestBody OrderRequest req,
                                         @AuthenticationPrincipal UserDetailsImpl userDetails,
                                         HttpServletRequest httpReq) {

        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }

        req.setUserId(user.getId());

        if (!rateLimitService.tryConsume("create_order:" + user.getId(), 5, 60)) {
            return ResponseEntity.status(429).body("Ban da tao qua nhieu don hang trong thoi gian ngan. Vui long thu lai sau.");
        }

        try {
            Order order = orderService.createOrder(req);

            if ("COD".equals(req.getPaymentMethod())) {
                orderService.updatePaymentStatus(order.getOrderCode(), "PAID", null);
                return ResponseEntity.ok(
                        Map.of("orderCode", order.getOrderCode(), "message", "Đặt hàng thành công")
                );

            } else if ("VNPAY".equals(req.getPaymentMethod())) {

                String ipAddr = getClientIp(httpReq);
                String paymentUrl = vnPayService.createPaymentUrl(order, ipAddr);

                return ResponseEntity.ok(Map.of("paymentUrl", paymentUrl));
            }

            return ResponseEntity.badRequest().body("Phương thức thanh toán không hợp lệ");

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    private String getClientIp(HttpServletRequest request) {
        return ClientIpUtils.getClientIp(request);
    }

    @GetMapping("/vnpay-return")
    public ResponseEntity<?> vnpayReturn(HttpServletRequest request) {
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

    @GetMapping("/vnpay-ipn")
    public ResponseEntity<?> vnpayIpn(HttpServletRequest request) {

        Map<String, String> fields = new HashMap<>();
        request.getParameterMap().forEach((k, v) -> fields.put(k, v[0]));

        String secureHash = fields.remove("vnp_SecureHash");
        fields.remove("vnp_SecureHashType");

        boolean valid = vnPayService.validateSignature(fields, secureHash);

        if (!valid) {
            return ResponseEntity.badRequest().body("Invalid checksum");
        }

        String responseCode = fields.get("vnp_ResponseCode");
        String orderCode = fields.get("vnp_OrderInfo");

        Order order = orderService.findByOrderCode(orderCode);

        if (!fields.get("vnp_Amount")
                .equals(String.valueOf((long) (order.getTotal() * 100)))) {
            return ResponseEntity.badRequest().body("Sai số tiền");
        }

        String transactionId = fields.get("vnp_TransactionNo");
        String payDate = fields.get("vnp_PayDate");
        if ("00".equals(responseCode)) {
            orderService.updatePaymentStatus(orderCode, "PAID", transactionId, payDate);
        }

        return ResponseEntity.ok("OK");
    }

    @GetMapping("/my")
    public ResponseEntity<Page<Order>> getMyOrders(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(orderService.getOrdersByUserIdAndStatus(user.getId(), status, pageable));
    }

    @PutMapping("/cancel/{orderId}")
    public ResponseEntity<?> cancelOrder(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long orderId,
            @RequestParam(required = false) String reason) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        orderService.cancelOrder(user.getId(), orderId, reason);
        return ResponseEntity.ok("Hủy đơn hàng thành công");
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<Order> getOrderDetail(@AuthenticationPrincipal UserDetailsImpl userDetails, @PathVariable Long orderId) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        Order order = orderService.getOrderById(orderId);
        if (!order.getUserId().equals(user.getId())) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(order);
    }

    @GetMapping("/has-purchased/{productId}")
    public ResponseEntity<Boolean> hasPurchasedProduct(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long productId) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.ok(false);
        }
        boolean hasPurchased = orderService.hasPurchasedProduct(user.getId(), productId);
        return ResponseEntity.ok(hasPurchased);
    }

    @PostMapping("/return-request")
    public ResponseEntity<?> requestReturn(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                           @RequestBody ReturnRequest request) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        try {
            orderService.requestReturn(user.getId(), request);
            return ResponseEntity.ok("Yêu cầu trả hàng đã được gửi");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/return-request/upload")
    public ResponseEntity<?> uploadReturnEvidence(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                                   @RequestParam("file") MultipartFile file) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body("File rỗng");
        }

        String contentType = file.getContentType();
        boolean isImage = contentType != null && contentType.startsWith("image/");
        boolean isVideo = contentType != null && contentType.startsWith("video/");

        if (!isImage && !isVideo) {
            return ResponseEntity.badRequest().body("Chỉ hỗ trợ file ảnh hoặc video");
        }

        if (isVideo && file.getSize() > 15 * 1024 * 1024) {
            return ResponseEntity.badRequest().body("Dung lượng video không được vượt quá 15MB");
        }

        try {
            String timestamp = Long.toString(System.currentTimeMillis(), 36);
            String random = UUID.randomUUID().toString().substring(0, 4);

            String extension = "";
            String originalFilename = file.getOriginalFilename();
            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }
            String newFilename = "EVID_" + timestamp + "_" + random + extension;

            Path uploadPath = Paths.get("uploads/");
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }
            Files.copy(file.getInputStream(), uploadPath.resolve(newFilename), StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/uploads/" + newFilename;
            return ResponseEntity.ok(Map.of("url", fileUrl));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Lỗi lưu file: " + e.getMessage());
        }
    }

    @PostMapping("/{orderId}/retry-payment")
    public ResponseEntity<?> retryPayment(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long orderId,
            HttpServletRequest httpReq) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        try {
            Order order = orderService.getOrderById(orderId);
            if (!order.getUserId().equals(user.getId())) {
                return ResponseEntity.status(403).body("Không có quyền truy cập");
            }
            if (!"PENDING_PAYMENT".equals(order.getOrderStatus())) {
                return ResponseEntity.badRequest().body("Đơn hàng không ở trạng thái chờ thanh toán");
            }
            String ipAddr = getClientIp(httpReq);
            String paymentUrl = vnPayService.createPaymentUrl(order, ipAddr);
            return ResponseEntity.ok(Map.of("paymentUrl", paymentUrl));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{orderId}/change-payment-method")
    public ResponseEntity<?> changePaymentMethod(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long orderId,
            @RequestBody Map<String, String> payload) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        try {
            String newPaymentMethod = payload.get("paymentMethod");
            orderService.changePaymentMethod(user.getId(), orderId, newPaymentMethod);
            return ResponseEntity.ok("Thay đổi phương thức thanh toán thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{orderId}/cancel-pending-payment")
    public ResponseEntity<?> cancelPendingPayment(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long orderId) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        try {
            orderService.cancelPendingPaymentOrder(user.getId(), orderId);
            return ResponseEntity.ok("Hủy đơn hàng thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}