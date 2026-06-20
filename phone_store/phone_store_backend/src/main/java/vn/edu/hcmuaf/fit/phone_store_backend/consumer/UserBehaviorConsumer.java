package vn.edu.hcmuaf.fit.phone_store_backend.consumer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Voucher;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Product;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VoucherService;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;

import java.time.Duration;
import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserBehaviorConsumer {

    private final RedisTemplate<String, String> redisTemplate;
    private final VoucherService voucherService;
    private final vn.edu.hcmuaf.fit.phone_store_backend.service.NotificationService notificationService;
    private final ProductRepository productRepository;

    @Value("${voucher.private.discount.percent:20}")
    private int privateDiscountPercent;

    @KafkaListener(topics = "user-product-views", groupId = "phone-store-group")
    public void listenProductView(String message) {
        log.info("Received view event: {}", message);
        try {
            String[] parts = message.split(":");
            if (parts.length != 2) return;

            Long userId = Long.parseLong(parts[0]);
            Long productId = Long.parseLong(parts[1]);

            String redisKey = "view_count:" + userId + ":" + productId;
            Long count = redisTemplate.opsForValue().increment(redisKey);
            redisTemplate.expire(redisKey, Duration.ofHours(24));

            log.info("User {} viewed product {} - Total views: {}", userId, productId, count);

            if (count != null && count >= 5) {

                boolean alreadyHasPrivate = voucherService.userHasPrivateVoucherForProduct(userId, productId);
                if (!alreadyHasPrivate) {

                    String productName = productRepository.findById(productId)
                            .map(Product::getName)
                            .orElse("Sản phẩm #" + productId);

                    Voucher v = voucherService.createPrivateVoucherForProduct(userId, productId, privateDiscountPercent);
                    log.info("Automatically created private voucher {} with {}% discount for user {} and product {}", v.getCode(), privateDiscountPercent, userId, productId);

                    String userMessage = "Bạn vừa nhận được ưu đãi độc quyền! Mã giảm " + privateDiscountPercent
                            + "% cho \"" + productName + "\" đã được thêm vào ví voucher của bạn."
                            + " Mã: " + v.getCode() + " — có hiệu lực trong 7 ngày. Đừng bỏ lỡ nhé!";
                    notificationService.createNotification(
                            userId,
                            "Ưu đãi bí mật độc quyền",
                            userMessage,
                            "PRIVATE_VOUCHER",
                            productId
                    );

                    String adminMessage = "Hệ thống đã tự động tặng mã giảm giá " + privateDiscountPercent + "% cho người dùng #" + userId + " đối với sản phẩm \"" + productName + "\" sau " + count + " lượt xem.";
                    notificationService.createNotification(
                            null,
                            "Tự động tặng Voucher riêng tư",
                            adminMessage,
                            "BEHAVIOR",
                            userId
                    );
                    log.info("Created automated behavior notifications for user {} and admin", userId);
                } else {
                    log.info("User {} already has private voucher for product {}", userId, productId);
                }

                redisTemplate.delete(redisKey);
            }

            String today = LocalDate.now().toString();
            String dailyKey = "product:daily:views:" + today;
            redisTemplate.opsForZSet().incrementScore(dailyKey, productId.toString(), 1);
            redisTemplate.expire(dailyKey, Duration.ofDays(2));
        } catch (Exception e) {
            log.error("Error processing view event: {}", e.getMessage());
        }
    }
}