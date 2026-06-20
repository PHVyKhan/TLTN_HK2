package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminOrderDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.OrderItemDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.OrderStatusHistoryDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.*;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.*;
import vn.edu.hcmuaf.fit.phone_store_backend.service.NotificationService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VNPayService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VoucherService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminOrderService {
    private final OrderRepository orderRepo;
    private final OrderStatusHistoryRepository historyRepo;
    private final ProductVariantRepository variantRepo;
    private final ActivityLogService activityLogService;
    private final UserRepository userRepo;
    private final NotificationService notificationService;
    private final VNPayService vnPayService;
    private final VoucherService voucherService;

    public Page<AdminOrderDTO> getAllOrders(String status, String keyword, LocalDateTime from, LocalDateTime to, Pageable pageable) {
        Page<Order> orders;
        if (status != null && !status.isEmpty()) {
            orders = orderRepo.findByOrderStatusOrderByCreatedAtDesc(status, pageable);
        } else {
            orders = orderRepo.findAllByOrderByCreatedAtDesc(pageable);
        }
        return orders.map(this::convertToSummaryDTO);
    }

    public Page<AdminOrderDTO> getOrdersWithFilters(String status, String paymentStatus, String keyword,
                                                    LocalDateTime from, LocalDateTime to,
                                                    Double minTotal, Double maxTotal, Pageable pageable) {
        return orderRepo.findWithFilters(status, paymentStatus, from, to, minTotal, maxTotal, keyword, pageable)
                .map(this::convertToSummaryDTO);
    }

    public AdminOrderDTO getOrderDetail(Long orderId) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
        AdminOrderDTO dto = new AdminOrderDTO();
        dto.setId(order.getId());
        dto.setOrderCode(order.getOrderCode());
        dto.setFullName(order.getFullName());
        dto.setPhone(order.getPhone());
        dto.setTotal(order.getTotal());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setOrderStatus(order.getOrderStatus());
        dto.setCreatedAt(order.getCreatedAt());

        dto.setReturnRequested(order.getReturnRequested());
        dto.setReturnReason(order.getReturnReason());
        dto.setReturnRequestedAt(order.getReturnRequestedAt());
        dto.setReturnStatus(order.getReturnStatus());
        dto.setReturnEvidenceUrl(order.getReturnEvidenceUrl());
        dto.setRefundAccountName(order.getRefundAccountName());
        dto.setRefundPhone(order.getRefundPhone());
        dto.setRefundBankName(order.getRefundBankName());
        dto.setRefundAccountNumber(order.getRefundAccountNumber());

        List<OrderItemDTO> itemDTOs = order.getItems().stream().map(item -> {
            OrderItemDTO itemDTO = new OrderItemDTO();
            itemDTO.setId(item.getId());
            itemDTO.setProductId(item.getProductId());
            itemDTO.setVariantId(item.getVariantId());
            itemDTO.setProductName(item.getProductName());
            itemDTO.setRam(item.getRam());
            itemDTO.setRom(item.getRom());
            itemDTO.setColor(item.getColor());
            itemDTO.setPrice(item.getPrice());
            itemDTO.setQuantity(item.getQuantity());
            itemDTO.setImage(item.getImage());
            return itemDTO;
        }).collect(Collectors.toList());
        dto.setItems(itemDTOs);

        List<OrderStatusHistoryDTO> historyDTOs = historyRepo.findByOrderIdOrderByCreatedAtDesc(orderId)
                .stream().map(this::convertToDTO).collect(Collectors.toList());
        dto.setStatusHistory(historyDTOs);

        return dto;
    }

    @Transactional
    public void updateOrderStatus(Long orderId, String newStatus, String note, User staff) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));

        User staffUser = userRepo.findById(staff.getId())
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));

        String oldStatus = order.getOrderStatus();
        order.setOrderStatus(newStatus);

        if ("SHIPPING".equals(newStatus)) {
            order.setShippedAt(LocalDateTime.now());
        } else if ("DELIVERED".equals(newStatus)) {
            order.setDeliveredAt(LocalDateTime.now());
            adjustLoyaltyPoints(order, "DELIVERED");
        } else if ("CANCELLED".equals(newStatus)) {
            order.setCancelledAt(LocalDateTime.now());

            for (OrderItem item : order.getItems()) {
                variantRepo.incrementStock(item.getVariantId(), item.getQuantity());
            }
            adjustLoyaltyPoints(order, "CANCELLED");

            if ("VNPAY".equals(order.getPaymentMethod()) && "PAID".equals(order.getPaymentStatus())) {
                boolean refundSuccess = vnPayService.refund(order, staffUser.getFullName());
                if (refundSuccess) {
                    order.setPaymentStatus("REFUNDED");
                } else {
                    order.setPaymentStatus("REFUND_FAILED");
                }
            }

            String cancelMsg = "Đơn hàng " + order.getOrderCode() + " đã bị từ chối/hủy bởi cửa hàng.";
            if (note != null && !note.isEmpty()) {
                cancelMsg += " Lý do: " + note;
            }
            if ("REFUND_FAILED".equals(order.getPaymentStatus())) {
                cancelMsg += " Hoàn tiền VNPay thất bại - vui lòng liên hệ cửa hàng để được hoàn tiền thủ công.";
            } else if ("REFUNDED".equals(order.getPaymentStatus())) {
                cancelMsg += " Tiền đã được hoàn về tài khoản VNPay của bạn.";
            }
            notificationService.createNotification(
                    order.getUserId(),
                    "Đơn hàng bị hủy",
                    cancelMsg,
                    "ORDER",
                    order.getId()
            );
        }

        orderRepo.save(order);

        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setStaff(staffUser);
        history.setFromStatus(oldStatus);
        history.setToStatus(newStatus);
        history.setNote(note);
        historyRepo.save(history);

        ActivityLog.ActionType logAction = "CANCELLED".equals(newStatus)
                ? ActivityLog.ActionType.ORDER_CANCEL
                : ActivityLog.ActionType.ORDER_STATUS_CHANGE;

        String description = String.format("Thay đổi trạng thái từ %s thành %s",
                getStatusLabel(oldStatus), getStatusLabel(newStatus));
        if (note != null && !note.isEmpty()) {
            description += ". Ghi chú: " + note;
        }

        activityLogService.recordActivity(
                staffUser,
                logAction,
                ActivityLog.ModuleType.ORDER,
                orderId,
                order.getOrderCode(),
                description,
                oldStatus,
                newStatus,
                null,
                null
        );
    }

    @Transactional
    public void confirmCancelRequest(Long orderId, boolean approve, String note, User staff) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));

        User staffUser = userRepo.findById(staff.getId())
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));

        if (!"CANCEL_REQUEST".equals(order.getOrderStatus())) {
            throw new RuntimeException("Đơn hàng không ở trạng thái yêu cầu hủy");
        }

        String oldStatus = order.getOrderStatus();
        String newStatus;

        if (approve) {
            newStatus = "CANCELLED";
            order.setOrderStatus("CANCELLED");
            order.setCancelledAt(LocalDateTime.now());

            for (OrderItem item : order.getItems()) {
                variantRepo.incrementStock(item.getVariantId(), item.getQuantity());
            }
            adjustLoyaltyPoints(order, "CANCELLED");

            if ("VNPAY".equals(order.getPaymentMethod()) && "PAID".equals(order.getPaymentStatus())) {
                boolean refundSuccess = vnPayService.refund(order, staffUser.getFullName());
                if (refundSuccess) {
                    order.setPaymentStatus("REFUNDED");
                } else {
                    order.setPaymentStatus("REFUND_FAILED");
                }
            }

            String approveMsg = "Yêu cầu hủy đơn hàng " + order.getOrderCode() + " đã được chấp nhận.";
            if ("REFUND_FAILED".equals(order.getPaymentStatus())) {
                approveMsg += "Hoàn tiền VNPay thất bại - vui lòng liên hệ cửa hàng để được hoàn tiền thủ công.";
            } else if ("REFUNDED".equals(order.getPaymentStatus())) {
                approveMsg += " Tiền đã được hoàn về tài khoản VNPay của bạn.";
            }
            notificationService.createNotification(
                    order.getUserId(),
                    "Xác nhận hủy đơn hàng",
                    approveMsg,
                    "ORDER",
                    order.getId()
            );
        } else {

            newStatus = order.getPreviousStatus() != null ? order.getPreviousStatus() : "PENDING";
            order.setOrderStatus(newStatus);
            order.setCancelReason(null);
            order.setPreviousStatus(null);

            String rejectMsg = "Yêu cầu hủy đơn hàng " + order.getOrderCode() + " đã bị từ chối.";
            if (note != null && !note.isEmpty()) {
                rejectMsg += " Lý do: " + note;
            }
            notificationService.createNotification(
                    order.getUserId(),
                    "Yêu cầu hủy đơn bị từ chối",
                    rejectMsg,
                    "ORDER",
                    order.getId()
            );
        }

        orderRepo.save(order);

        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setStaff(staffUser);
        history.setFromStatus(oldStatus);
        history.setToStatus(newStatus);
        history.setNote(note);
        historyRepo.save(history);

        String description = approve
                ? "Xác nhận hủy đơn hàng. Lý do hủy: " + (order.getCancelReason() != null ? order.getCancelReason() : "")
                : "Từ chối yêu cầu hủy đơn hàng";
        if (note != null && !note.isEmpty()) description += ". Ghi chú: " + note;

        ActivityLog.ActionType logAction = approve
                ? ActivityLog.ActionType.ORDER_CANCEL
                : ActivityLog.ActionType.ORDER_STATUS_CHANGE;

        activityLogService.recordActivity(staffUser, logAction, ActivityLog.ModuleType.ORDER,
                orderId, order.getOrderCode(), description, oldStatus, newStatus, null, null);
    }

    @Transactional
    public void confirmReturnRequest(Long orderId, boolean approve, String note, User staff) {
        Order order = orderRepo.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Đơn hàng không tồn tại"));

        User staffUser = userRepo.findById(staff.getId())
                .orElseThrow(() -> new RuntimeException("Nhân viên không tồn tại"));

        if (!"RETURN_REQUEST".equals(order.getOrderStatus())) {
            throw new RuntimeException("Đơn hàng không có yêu cầu trả hàng đang chờ");
        }

        String oldStatus = order.getOrderStatus();

        if (approve) {
            order.setReturnStatus("APPROVED");
            order.setOrderStatus("RETURNED");

            for (OrderItem item : order.getItems()) {
                variantRepo.incrementStock(item.getVariantId(), item.getQuantity());
            }
            adjustLoyaltyPoints(order, "RETURNED");

            if ("VNPAY".equals(order.getPaymentMethod()) && "PAID".equals(order.getPaymentStatus())) {
                boolean refundSuccess = vnPayService.refund(order, staffUser.getFullName());
                if (refundSuccess) {
                    order.setPaymentStatus("REFUNDED");
                } else {
                    order.setPaymentStatus("REFUND_FAILED");
                }
            }

            notificationService.createNotification(
                    order.getUserId(),
                    "Yêu cầu trả hàng được duyệt",
                    "Đơn hàng " + order.getOrderCode() + " đã được chấp nhận trả hàng. Chúng tôi sẽ liên hệ xử lý hoàn tiền.",
                    "ORDER",
                    order.getId()
            );
        } else {
            order.setReturnStatus("REJECTED");
            order.setOrderStatus("DELIVERED");

            notificationService.createNotification(
                    order.getUserId(),
                    "Yêu cầu trả hàng bị từ chối",
                    "Đơn hàng " + order.getOrderCode() + " không được chấp nhận trả hàng. Lý do: " + (note != null ? note : "Không đủ điều kiện"),
                    "ORDER",
                    order.getId()
            );
        }

        orderRepo.save(order);

        OrderStatusHistory history = new OrderStatusHistory();
        history.setOrder(order);
        history.setStaff(staffUser);
        history.setFromStatus(oldStatus);
        history.setToStatus(order.getOrderStatus());
        history.setNote(note);
        historyRepo.save(history);

        String description = approve ? "Duyệt yêu cầu trả hàng" : "Từ chối yêu cầu trả hàng";
        if (note != null && !note.isEmpty()) description += ". Ghi chú: " + note;

        activityLogService.recordActivity(staffUser, ActivityLog.ActionType.ORDER_STATUS_CHANGE, ActivityLog.ModuleType.ORDER,
                orderId, order.getOrderCode(), description, oldStatus, order.getOrderStatus(), null, null);
    }

    private AdminOrderDTO convertToSummaryDTO(Order order) {
        AdminOrderDTO dto = new AdminOrderDTO();
        dto.setId(order.getId());
        dto.setOrderCode(order.getOrderCode());
        dto.setFullName(order.getFullName());
        dto.setPhone(order.getPhone());
        dto.setTotal(order.getTotal());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setOrderStatus(order.getOrderStatus());
        dto.setCreatedAt(order.getCreatedAt());

        return dto;
    }

    private OrderStatusHistoryDTO convertToDTO(OrderStatusHistory h) {
        OrderStatusHistoryDTO dto = new OrderStatusHistoryDTO();
        dto.setId(h.getId());
        dto.setStaffName(h.getStaff() != null ? h.getStaff().getFullName() : "Hệ thống");
        dto.setFromStatus(h.getFromStatus());
        dto.setToStatus(h.getToStatus());
        dto.setNote(h.getNote());
        dto.setCreatedAt(h.getCreatedAt());
        return dto;
    }

    private String getStatusLabel(String status) {
        if (status == null) return "Không xác định";
        return switch (status) {
            case "PENDING_PAYMENT"                     -> "Chờ thanh toán";
            case "PENDING"                             -> "Chờ xác nhận";
            case "CONFIRMED", "PROCESSING"             -> "Đã xác nhận";
            case "PACKAGING"                           -> "Đang đóng gói";
            case "SHIPPING", "SHIPPED"                 -> "Đang giao";
            case "DELIVERED"                           -> "Đã giao";
            case "CANCELLED"                           -> "Đã hủy";
            case "FAILED"                              -> "Thất bại";
            case "CANCEL_REQUEST", "CANCEL_REQUESTED" -> "Yêu cầu hủy";
            case "RETURN_REQUEST", "RETURN_REQUESTED" -> "Yêu cầu trả hàng";
            case "RETURNED"                            -> "Đã trả hàng";
            case "REFUNDED"                            -> "Đã hoàn tiền";
            default -> status;
        };
    }

    private void adjustLoyaltyPoints(Order order, String action) {
        if (order.getUserId() == null) return;

        userRepo.findById(order.getUserId()).ifPresent(user -> {
            if ("DELIVERED".equals(action)) {
                double total = order.getTotal() != null ? order.getTotal() : 0.0;
                int pointsEarned = (int) (total / 100000);
                if (pointsEarned > 0) {
                    int currentPoints = user.getLoyaltyPoints() != null ? user.getLoyaltyPoints() : 0;
                    int newPoints = currentPoints + pointsEarned;
                    user.setLoyaltyPoints(newPoints);
                    updateRank(user, newPoints);
                    userRepo.save(user);
                }
            } else if ("RETURNED".equals(action)) {
                double total = order.getTotal() != null ? order.getTotal() : 0.0;
                int pointsEarned = (int) (total / 100000);
                int currentPoints = user.getLoyaltyPoints() != null ? user.getLoyaltyPoints() : 0;
                int newPoints = Math.max(0, currentPoints - pointsEarned);

                user.setLoyaltyPoints(newPoints);
                updateRank(user, newPoints);
                userRepo.save(user);
            }
        });
    }

    private void updateRank(User user, int points) {
        String oldRank = user.getMembershipRank() != null ? user.getMembershipRank() : "BRONZE";
        String newRank = "BRONZE";
        if (points >= 2000) {
            newRank = "DIAMOND";
        } else if (points >= 500) {
            newRank = "GOLD";
        } else if (points >= 100) {
            newRank = "SILVER";
        }

        if (!newRank.equalsIgnoreCase(oldRank)) {
            user.setMembershipRank(newRank);
            int oldWeight = getRankWeight(oldRank);
            int newWeight = getRankWeight(newRank);
            if (newWeight > oldWeight) {
                try {
                    voucherService.giftMonthlyRankVouchers(user.getId());
                } catch (Exception e) {

                    log.error("[Membership] Lỗi khi tặng voucher hạng cho user {} sau khi lên hạng {}: {}",
                            user.getId(), newRank, e.getMessage(), e);
                }
            }
        }
    }

    private int getRankWeight(String rank) {
        if (rank == null) return 0;
        return switch (rank.toUpperCase()) {
            case "SILVER" -> 1;
            case "GOLD" -> 2;
            case "DIAMOND" -> 3;
            default -> 0;
        };
    }
}
