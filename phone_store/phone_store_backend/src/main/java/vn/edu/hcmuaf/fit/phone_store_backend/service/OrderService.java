package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.OrderItemRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.OrderRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ReturnRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.OrderItem;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Voucher;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderItemRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductVariantRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepo;
    private final OrderItemRepository orderItemRepo;
    private final ProductVariantRepository variantRepo;
    private final VoucherService voucherService;
    private final GHNService ghnService;
    private final CartService cartService;
    private final NotificationService notificationService;
    private final UserRepository userRepo;

    @Transactional
    public Order createOrder(OrderRequest req) {

        long pendingOrders = orderRepo.countByUserIdAndOrderStatus(req.getUserId(), "PENDING_PAYMENT");
        if (pendingOrders >= 3) {
            throw new RuntimeException("Bạn đang có quá 3 đơn hàng đang chờ thanh toán. Vui lòng thanh toán hoặc hủy các đơn cũ trước khi đặt đơn mới để tránh rủi ro spam.");
        }

        for (OrderItemRequest itemReq : req.getItems()) {
            int affected = variantRepo.decrementStock(
                    itemReq.getVariantId(), itemReq.getQuantity());
            if (affected == 0) {

                throw new RuntimeException(
                        "Sản phẩm '" + itemReq.getName() + "' không đủ số lượng trong kho.");
            }

            cartService.removeItem(req.getUserId(), itemReq.getVariantId());

            variantRepo.findById(itemReq.getVariantId()).ifPresent(variant -> {
                if (variant.getStock() != null && variant.getStock() <= 5) {
                    String productName = variant.getProduct() != null ? variant.getProduct().getName() : "Sản phẩm";
                    StringBuilder spec = new StringBuilder();
                    if (variant.getRam() != null) spec.append(" RAM ").append(variant.getRam()).append("GB");
                    if (variant.getRom() != null) spec.append(" ROM ").append(variant.getRom()).append("GB");
                    if (variant.getColor() != null) spec.append(" Màu ").append(variant.getColor());

                    String msg = "Sản phẩm \"" + productName + spec.toString() + "\" chỉ còn " + variant.getStock() + " chiếc trong kho. Vui lòng nhập thêm hàng gấp!";
                    notificationService.createNotification(
                            null,
                            "Cảnh báo hết hàng!",
                            msg,
                            "LOW_STOCK",
                            variant.getProduct() != null ? variant.getProduct().getId() : null
                    );
                }
            });
        }

        double discount = 0;
        double shippingDiscount = 0;
        boolean isFreeShip = false;

        if (req.getVoucherId() != null) {
            Voucher voucher = voucherService.validateAndUse(req.getUserId(), req.getVoucherId(), req.getSubtotal(), null);
            discount = voucherService.calculateDiscount(voucher, req.getSubtotal());
        }

        if (req.getShippingVoucherId() != null) {
            Voucher shipVoucher = voucherService.validateAndUse(req.getUserId(), req.getShippingVoucherId(), req.getSubtotal(), null);
            if ("FREE_SHIP".equals(shipVoucher.getApplicationType())) {
                isFreeShip = true;
            }
        }

        double shippingFee;
        try {
            shippingFee = ghnService.calculateShippingFee(req.getDistrictId(), req.getWardCode(), req.getTotalWeight());
        } catch (Exception e) {
            shippingFee = 15000.0;
        }

        if (isFreeShip) {
            shippingDiscount = shippingFee;
            shippingFee = 0;
        }

        int pointsUsed = 0;
        double pointsDiscount = 0.0;

        double total = req.getSubtotal() - discount + shippingFee;

        Order order = new Order();
        order.setUserId(req.getUserId());
        order.setOrderCode(generateOrderCode());
        order.setFullName(req.getFullName());
        order.setPhone(req.getPhone());
        order.setAddress(req.getAddress());
        order.setProvince(req.getProvinceId());
        order.setDistrict(req.getDistrictId());
        order.setWard(req.getWardCode());
        order.setShippingFee(shippingFee);
        order.setSubtotal(req.getSubtotal());
        order.setTotal(total);
        order.setVoucherId(req.getVoucherId());
        order.setDiscountAmount(discount);
        order.setShippingVoucherId(req.getShippingVoucherId());
        order.setShippingDiscountAmount(shippingDiscount);
        order.setPointsUsed(pointsUsed);
        order.setPointsDiscount(pointsDiscount);
        order.setPaymentMethod(req.getPaymentMethod());
        order.setProvinceName(ghnService.getProvinceName(req.getProvinceId()));
        order.setDistrictName(ghnService.getDistrictName(req.getProvinceId(), req.getDistrictId()));
        order.setWardName(ghnService.getWardName(req.getDistrictId(), req.getWardCode()));

        if ("VNPAY".equals(req.getPaymentMethod())) {
            order.setOrderStatus("PENDING_PAYMENT");
            order.setPaymentExpiredAt(LocalDateTime.now().plusMinutes(15));
        } else {
            order.setOrderStatus("PENDING");
        }
        order.setPaymentStatus("PENDING");
        order.setCreatedAt(LocalDateTime.now());
        order = orderRepo.save(order);

        for (OrderItemRequest itemReq : req.getItems()) {
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProductId(itemReq.getProductId());
            item.setVariantId(itemReq.getVariantId());
            item.setProductName(itemReq.getName());
            item.setRam(itemReq.getRam());
            item.setRom(itemReq.getRom());
            item.setColor(itemReq.getColor());
            item.setPrice(itemReq.getPrice());
            item.setQuantity(itemReq.getQuantity());
            item.setImage(itemReq.getImage());
            orderItemRepo.save(item);
        }

        if ("COD".equals(req.getPaymentMethod())) {
            if (req.getVoucherId() != null) {
                voucherService.markVoucherUsed(req.getUserId(), req.getVoucherId());
            }
            if (req.getShippingVoucherId() != null) {
                voucherService.markVoucherUsed(req.getUserId(), req.getShippingVoucherId());
            }
        }

        Order savedOrder = orderRepo.save(order);

        notificationService.createNotification(
                savedOrder.getUserId(),
                "Đặt hàng thành công",
                "Đơn hàng " + savedOrder.getOrderCode() + " đã được tạo thành công.",
                "ORDER",
                savedOrder.getId()
        );

        if ("COD".equals(savedOrder.getPaymentMethod())) {
            notificationService.createNotification(
                    null,
                    "Đơn hàng mới",
                    "Có đơn hàng mới " + savedOrder.getOrderCode() + " thanh toán COD cần xác nhận.",
                    "ORDER",
                    savedOrder.getId()
            );
        }

        return savedOrder;
    }

    @Transactional
    public void rollbackStockAndVoucher(Order order) {

        List<OrderItem> items = order.getItems();
        if (items != null) {
            for (OrderItem item : items) {
                variantRepo.incrementStock(item.getVariantId(), item.getQuantity());
            }
        }

        if (order.getVoucherId() != null) {
            voucherService.unmarkVoucherUsed(order.getUserId(), order.getVoucherId());
        }
        if (order.getShippingVoucherId() != null) {
            voucherService.unmarkVoucherUsed(order.getUserId(), order.getShippingVoucherId());
        }
    }

    private String generateOrderCode() {
        return "ORD" + System.currentTimeMillis();
    }

    @Transactional
    public void updatePaymentStatus(String orderCode, String status, String transactionId) {
        updatePaymentStatus(orderCode, status, transactionId, null);
    }

    @Transactional
    public void updatePaymentStatus(String orderCode, String status, String transactionId, String payDate) {
        Order order = orderRepo.findByOrderCode(orderCode).orElseThrow(() -> new RuntimeException("Order not found"));

        if ("PAID".equals(order.getPaymentStatus())) return;
        if (!("PENDING".equals(order.getPaymentStatus()) || "FAILED".equals(order.getPaymentStatus()))) return;
        if (transactionId != null && transactionId.equals(order.getVnpayTransactionId())) {

            return;
        }

        order.setPaymentStatus(status);

        if (transactionId != null) {
            order.setVnpayTransactionId(transactionId);
        }
        if (payDate != null) {
            order.setVnpayPayDate(payDate);
        }

        if ("PAID".equals(status)) {

            if ("PENDING_PAYMENT".equals(order.getOrderStatus())) {
                order.setOrderStatus("PENDING");
            }

            if (!"COD".equals(order.getPaymentMethod())) {
                if (order.getVoucherId() != null) {
                    voucherService.markVoucherUsed(order.getUserId(), order.getVoucherId());
                }
                if (order.getShippingVoucherId() != null) {
                    voucherService.markVoucherUsed(order.getUserId(), order.getShippingVoucherId());
                }
            }

            if ("VNPAY".equals(order.getPaymentMethod())) {
                notificationService.createNotification(
                        null,
                        "Đơn hàng mới (VNPay)",
                        "Đơn hàng " + order.getOrderCode() + " đã thanh toán VNPay thành công, cần xác nhận.",
                        "ORDER",
                        order.getId()
                );
            }
        }

        orderRepo.save(order);
    }

    public Order findByOrderCode(String orderCode) {
        return orderRepo.findByOrderCode(orderCode).orElseThrow(() -> new RuntimeException("Order not found"));
    }

    public Page<Order> getOrdersByUserId(Long userId, Pageable pageable) {
        return orderRepo.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public Page<Order> getOrdersByUserIdAndStatus(Long userId, String status, Pageable pageable) {
        if (status == null || status.isEmpty()) {
            return orderRepo.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        }
        return orderRepo.findByUserIdAndOrderStatusOrderByCreatedAtDesc(userId, status, pageable);
    }

    @Transactional
    public void updateOrderStatus(Long orderId, String newStatus) {
        Order order = orderRepo.findById(orderId).orElseThrow(() -> new RuntimeException("Order not found"));
        order.setOrderStatus(newStatus);
        if ("SHIPPING".equals(newStatus)) {
            order.setShippedAt(LocalDateTime.now());
        } else if ("DELIVERED".equals(newStatus)) {
            order.setDeliveredAt(LocalDateTime.now());
        }
        orderRepo.save(order);
    }

    @Transactional
    public void cancelOrder(Long userId, Long orderId, String reason) {
        Order order = orderRepo.findById(orderId).orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));
        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền hủy đơn hàng này");
        }
        if (!"PENDING".equals(order.getOrderStatus()) && !"CONFIRMED".equals(order.getOrderStatus())) {
            throw new RuntimeException("Không thể yêu cầu hủy đơn hàng ở trạng thái hiện tại");
        }

        order.setPreviousStatus(order.getOrderStatus());
        order.setOrderStatus("CANCEL_REQUEST");
        order.setCancelReason(reason);
        orderRepo.save(order);

        notificationService.createNotification(
                null,
                "Yêu cầu hủy đơn hàng",
                "Đơn hàng " + order.getOrderCode() + " có yêu cầu hủy. Lý do: " + (reason != null ? reason : "Không có"),
                "ORDER",
                order.getId()
        );
    }

    public Order getOrderById(Long orderId) {
        return orderRepo.findById(orderId).orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
    }

    public boolean hasPurchasedProduct(Long userId, Long productId) {
        return orderRepo.existsByUserIdAndProductIdAndOrderStatusDelivered(userId, productId);
    }

    @Transactional
    public void requestReturn(Long userId, ReturnRequest request) {
        Order order = orderRepo.findById(request.getOrderId())
                .orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));
        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền thực hiện");
        }
        if (!"DELIVERED".equals(order.getOrderStatus())) {
            throw new RuntimeException("Chỉ có thể yêu cầu trả hàng với đơn hàng đã giao");
        }

        if (order.getDeliveredAt() != null &&
                order.getDeliveredAt().plusDays(7).isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Đã quá 7 ngày kể từ khi nhận hàng, không thể trả hàng");
        }
        if (Boolean.TRUE.equals(order.getReturnRequested())) {
            throw new RuntimeException("Bạn đã gửi yêu cầu trả hàng cho đơn hàng này rồi");
        }
        order.setReturnRequested(true);
        order.setReturnReason(request.getReason());
        order.setReturnRequestedAt(LocalDateTime.now());
        order.setReturnStatus("PENDING");
        order.setOrderStatus("RETURN_REQUEST");
        order.setReturnEvidenceUrl(request.getReturnEvidenceUrl());
        order.setRefundAccountName(request.getRefundAccountName());
        order.setRefundPhone(request.getRefundPhone());
        order.setRefundBankName(request.getRefundBankName());
        order.setRefundAccountNumber(request.getRefundAccountNumber());
        orderRepo.save(order);

        notificationService.createNotification(
                null,
                "Yêu cầu trả hàng",
                "Đơn hàng " + order.getOrderCode() + " có yêu cầu trả hàng. Lý do: " + (request.getReason() != null ? request.getReason() : "Không có"),
                "ORDER",
                order.getId()
        );

    }

    @Transactional
    public void changePaymentMethod(Long userId, Long orderId, String newPaymentMethod) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));

        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền thực hiện");
        }

        if (!"PENDING_PAYMENT".equals(order.getOrderStatus())) {
            throw new RuntimeException("Chỉ có thể thay đổi phương thức thanh toán cho đơn hàng đang chờ thanh toán");
        }

        if (!("COD".equals(newPaymentMethod) || "VNPAY".equals(newPaymentMethod))) {
            throw new RuntimeException("Phương thức thanh toán không hợp lệ");
        }

        if ("COD".equals(newPaymentMethod)) {
            order.setPaymentMethod("COD");
            order.setOrderStatus("PENDING");
            order.setPaymentStatus("PAID");
            order.setPaymentExpiredAt(null);

            if (order.getVoucherId() != null) {
                voucherService.markVoucherUsed(order.getUserId(), order.getVoucherId());
            }
            if (order.getShippingVoucherId() != null) {
                voucherService.markVoucherUsed(order.getUserId(), order.getShippingVoucherId());
            }

            orderRepo.save(order);

            notificationService.createNotification(
                    order.getUserId(),
                    "Đổi phương thức thanh toán thành công",
                    "Đơn hàng " + order.getOrderCode() + " đã chuyển sang phương thức COD. Vui lòng thanh toán khi nhận hàng.",
                    "ORDER",
                    order.getId()
            );
        } else if ("VNPAY".equals(newPaymentMethod)) {

            order.setPaymentMethod("VNPAY");
            order.setPaymentStatus("PENDING");
            order.setPaymentExpiredAt(LocalDateTime.now().plusMinutes(15));
            orderRepo.save(order);

            notificationService.createNotification(
                    order.getUserId(),
                    "Đổi phương thức thanh toán thành công",
                    "Đơn hàng " + order.getOrderCode() + " đã chuyển sang VNPay. Vui lòng thanh toán trong 15 phút.",
                    "ORDER",
                    order.getId()
            );
        }
    }

    @Transactional
    public void cancelPendingPaymentOrder(Long userId, Long orderId) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));

        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền thực hiện");
        }

        if (!"PENDING_PAYMENT".equals(order.getOrderStatus())) {
            throw new RuntimeException("Chỉ có thể hủy đơn hàng đang chờ thanh toán");
        }

        for (OrderItem item : orderItemRepo.findByOrderId(orderId)) {
            variantRepo.incrementStock(item.getVariantId(), item.getQuantity());
        }

        if (order.getVoucherId() != null) {
            voucherService.unmarkVoucherUsed(order.getUserId(), order.getVoucherId());
        }
        if (order.getShippingVoucherId() != null) {
            voucherService.unmarkVoucherUsed(order.getUserId(), order.getShippingVoucherId());
        }

        order.setOrderStatus("CANCELLED");
        order.setPaymentStatus("FAILED");
        order.setCancelledAt(LocalDateTime.now());
        order.setCancelReason("Người dùng hủy thanh toán");
        orderRepo.save(order);

        notificationService.createNotification(
                order.getUserId(),
                "Đơn hàng đã bị hủy",
                "Đơn hàng " + order.getOrderCode() + " đã bị hủy. Hàng đã được hoàn lại kho.",
                "ORDER",
                order.getId()
        );
    }
}