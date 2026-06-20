package vn.edu.hcmuaf.fit.phone_store_backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.service.NotificationService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.OrderService;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class OrderTimeoutScheduler {

    private final OrderRepository orderRepo;
    private final OrderService orderService;
    private final NotificationService notificationService;

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void cancelExpiredVnpayOrders() {
        List<Order> expiredOrders = orderRepo.findExpiredVnpayOrders(LocalDateTime.now());

        if (expiredOrders.isEmpty()) return;

        log.info("[OrderTimeoutScheduler] Tìm thấy {} đơn VNPAY hết hạn, bắt đầu xử lý...", expiredOrders.size());

        for (Order order : expiredOrders) {
            try {

                orderService.rollbackStockAndVoucher(order);

                order.setPaymentStatus("FAILED");
                order.setOrderStatus("CANCELLED");
                order.setCancelledAt(LocalDateTime.now());
                order.setCancelReason("Hết thời gian thanh toán VNPAY (15 phút)");
                orderRepo.save(order);

                notificationService.createNotification(
                        order.getUserId(),
                        "Đơn hàng đã bị hủy",
                        "Đơn hàng " + order.getOrderCode()
                                + " đã bị hủy do không thanh toán trong 15 phút. Vui lòng đặt lại.",
                        "ORDER",
                        order.getId()
                );

                log.info("[OrderTimeoutScheduler] Đã hủy đơn {} - user {}", order.getOrderCode(), order.getUserId());
            } catch (Exception e) {
                log.error("[OrderTimeoutScheduler] Lỗi khi xử lý đơn {}: {}", order.getOrderCode(), e.getMessage());
            }
        }
    }
}
