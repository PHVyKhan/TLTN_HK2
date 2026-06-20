package vn.edu.hcmuaf.fit.phone_store_backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserVoucherRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.service.NotificationService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VoucherService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.ActivityLogService;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class MembershipDowngradeScheduler {

    private final UserRepository userRepo;
    private final OrderRepository orderRepo;
    private final NotificationService notificationService;
    private final ActivityLogService activityLogService;
    private final VoucherService voucherService;
    private final UserVoucherRepository userVoucherRepo;

    @Scheduled(cron = "0 0 2 * * ?")
    @Transactional
    public void processMembershipDowngrade() {
        log.info("[MembershipDowngradeScheduler] Bắt đầu quét hạ bậc thành viên do không hoạt động...");
        List<User> users = userRepo.findAll();
        LocalDateTime thresholdDate = LocalDateTime.now().minusMonths(6);

        int downgradeCount = 0;

        for (User user : users) {
            if (user.isDeleted() || user.getMembershipRank() == null || "BRONZE".equalsIgnoreCase(user.getMembershipRank())) {
                continue;
            }

            LocalDateTime lastDelivered = orderRepo.findLastDeliveredAtByUserId(user.getId());

            LocalDateTime referenceDate = lastDelivered != null ? lastDelivered : user.getCreatedAt();
            if (referenceDate == null) {
                referenceDate = LocalDateTime.now();
            }

            if (referenceDate.isBefore(thresholdDate)) {
                String oldRank = user.getMembershipRank();
                int oldPoints = user.getLoyaltyPoints() != null ? user.getLoyaltyPoints() : 0;

                String newRank = "BRONZE";
                int newPoints = 0;

                switch (oldRank.toUpperCase()) {
                    case "DIAMOND":
                        newRank = "GOLD";
                        newPoints = 500;
                        break;
                    case "GOLD":
                        newRank = "SILVER";
                        newPoints = 100;
                        break;
                    case "SILVER":
                    default:
                        newRank = "BRONZE";
                        newPoints = 0;
                        break;
                }

                log.info("[MembershipDowngradeScheduler] Hạ bậc User ID {} ({}) từ {} xuống {} (Điểm {} -> {})",
                        user.getId(), user.getEmail(), oldRank, newRank, oldPoints, newPoints);

                user.setMembershipRank(newRank);
                user.setLoyaltyPoints(newPoints);
                userRepo.save(user);

                try {
                    notificationService.createNotification(
                            user.getId(),
                            "Hạng thành viên của bạn đã thay đổi",
                            "Do tài khoản không có đơn hàng thành công nào trong 6 tháng qua, hạng thành viên của bạn đã bị hạ xuống "
                                    + newRank + " và điểm tích lũy được điều chỉnh về " + newPoints + " điểm.",
                            "RANK_DOWNGRADE",
                            null
                    );
                } catch (Exception e) {
                    log.error("[MembershipDowngradeScheduler] Lỗi gửi thông báo cho user ID {}: {}", user.getId(), e.getMessage());
                }

                try {
                    activityLogService.recordActivity(
                            null,
                            ActivityLog.ActionType.USER_UPDATE,
                            ActivityLog.ModuleType.USER,
                            user.getId(),
                            user.getEmail(),
                            "Tự động hạ bậc thành viên do không hoạt động trong 6 tháng",
                            "Rank: " + oldRank + ", Points: " + oldPoints,
                            "Rank: " + newRank + ", Points: " + newPoints,
                            "127.0.0.1",
                            "System Scheduler"
                    );
                } catch (Exception e) {
                    log.error("[MembershipDowngradeScheduler] Lỗi ghi log activity cho user ID {}: {}", user.getId(), e.getMessage());
                }

                downgradeCount++;
            }
        }

        log.info("[MembershipDowngradeScheduler] Hoàn tất quét. Đã hạ bậc {} người dùng.", downgradeCount);
    }

    @Scheduled(cron = "0 0 1 1 * ?")
    @Transactional
    public void processMonthlyVoucherGifting() {
        log.info("[MembershipDowngradeScheduler] Bắt đầu tự động reset và tặng voucher thành viên hàng tháng...");

        String currentMonth = java.time.LocalDateTime.now()
                .format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM"));
        try {
            int resetCount = userVoucherRepo.resetMonthlyUsageForNewMonth(currentMonth);
            log.info("[MembershipDowngradeScheduler] Đã reset monthly count cho {} bản ghi rank voucher.", resetCount);
        } catch (Exception e) {
            log.error("[MembershipDowngradeScheduler] Lỗi bulk reset monthly voucher usage: {}", e.getMessage());
        }

        List<User> users = userRepo.findAll();
        int giftedCount = 0;

        for (User user : users) {
            if (user.isDeleted() || user.getMembershipRank() == null || "BRONZE".equalsIgnoreCase(user.getMembershipRank())) {
                continue;
            }

            try {
                voucherService.giftMonthlyRankVouchers(user.getId());
                giftedCount++;
            } catch (Exception e) {
                log.error("[MembershipDowngradeScheduler] Lỗi tặng voucher thành viên hàng tháng cho User ID {}: {}", user.getId(), e.getMessage());
            }
        }

        log.info("[MembershipDowngradeScheduler] Hoàn tất tặng voucher hàng tháng cho {} thành viên.", giftedCount);
    }
}

