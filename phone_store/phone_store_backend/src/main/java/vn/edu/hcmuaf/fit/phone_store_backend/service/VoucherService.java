package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.CartItemDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.UserVoucher;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Voucher;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserVoucherRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.VoucherRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Random;

@Slf4j
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class VoucherService {

    private final VoucherRepository voucherRepo;
    private final UserVoucherRepository userVoucherRepo;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    private static final DateTimeFormatter MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");

    public List<Voucher> getAll() {
        LocalDateTime now = LocalDateTime.now();
        return voucherRepo.findByStatusTrueAndIsPublicTrue().stream()
                .filter(v -> !Boolean.TRUE.equals(v.getIsRankVoucher()))
                .filter(v -> (v.getEndDate() == null || v.getEndDate().isAfter(now)))
                .filter(v -> v.getQuantity() == null || v.getUsed() == null || v.getUsed() < v.getQuantity())
                .toList();
    }

    public Voucher getVoucherById(Long id) {
        return voucherRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
    }

    public Voucher getVoucherByCode(String code) {
        return voucherRepo.findByCodeAndDeletedFalse(code)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
    }

    private boolean isVoucherUsedByUser(Long userId, Long voucherId) {
        return userVoucherRepo.existsByUserIdAndVoucherIdAndIsUsedTrue(userId, voucherId);
    }

    public List<UserVoucher> getMySavedVouchers(Long userId) {
        return userVoucherRepo.findByUserId(userId);
    }

    private String getCurrentMonth() {
        return LocalDateTime.now().format(MONTH_FORMATTER);
    }

    private boolean hasRemainingMonthlyUsage(Long userId, Voucher v) {
        Optional<UserVoucher> uvOpt = userVoucherRepo.findByUserIdAndVoucherId(userId, v.getId());
        if (uvOpt.isEmpty()) return false;

        UserVoucher uv = uvOpt.get();
        String currentMonth = getCurrentMonth();

        int usedThisMonth = 0;
        if (currentMonth.equals(uv.getUsageMonth())) {
            usedThisMonth = uv.getMonthlyUsageCount() != null ? uv.getMonthlyUsageCount() : 0;
        }

        int maxPerMonth = v.getMaxUsagePerUserPerMonth() != null ? v.getMaxUsagePerUserPerMonth() : 5;
        return usedThisMonth < maxPerMonth;
    }

    public Voucher validateAndUse(Long userId, Long voucherId, double total, String code) {
        Voucher v = null;
        if (voucherId != null) {
            v = voucherRepo.findById(voucherId)
                    .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        } else if (code != null) {
            v = voucherRepo.findByCodeAndDeletedFalse(code)
                    .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        } else {
            throw new RuntimeException("Phải cung cấp voucher ID hoặc mã");
        }

        validateVoucher(userId, v);
        if (total < v.getMinOrder()) {
            throw new RuntimeException("Đơn hàng chưa đạt giá trị tối thiểu");
        }
        if (!Boolean.TRUE.equals(v.getIsRankVoucher()) && isVoucherUsedByUser(userId, v.getId())) {
            throw new RuntimeException("Bạn đã sử dụng voucher này rồi");
        }
        return v;
    }

    private void validateVoucher(Long userId, Voucher v) {
        if (!Boolean.TRUE.equals(v.getStatus())) {
            throw new RuntimeException("Voucher bị khóa");
        }
        if (v.getStartDate() != null && v.getStartDate().isAfter(LocalDateTime.now())) {
            throw new RuntimeException("Voucher chưa bắt đầu");
        }
        if (v.getEndDate() != null && v.getEndDate().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Voucher đã hết hạn");
        }
        if (v.getQuantity() != null && v.getUsed() != null && v.getUsed() >= v.getQuantity()) {
            throw new RuntimeException("Voucher đã hết lượt");
        }

        if (v.getRequiredRank() != null && !v.getRequiredRank().trim().isEmpty()) {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("Người dùng không tồn tại"));
            String userRank = user.getMembershipRank() != null ? user.getMembershipRank() : "BRONZE";

            int userWeight = getRankWeight(userRank);
            int requiredWeight = getRankWeight(v.getRequiredRank());
            if (userWeight < requiredWeight) {
                throw new RuntimeException("Voucher này chỉ dành cho khách hàng có hạng thành viên từ " + v.getRequiredRank() + " trở lên.");
            }
        }

        if (Boolean.TRUE.equals(v.getIsRankVoucher())) {
            if (!hasRemainingMonthlyUsage(userId, v)) {
                int maxPerMonth = v.getMaxUsagePerUserPerMonth() != null ? v.getMaxUsagePerUserPerMonth() : 5;
                throw new RuntimeException("Bạn đã sử dụng hết " + maxPerMonth + " lượt voucher thành viên trong tháng này.");
            }
        }

        if ("NEW_CUSTOMER".equals(v.getScope())) {
            Long count = orderRepository.countByUserId(userId);
            if (count > 0) {
                throw new RuntimeException("Voucher chỉ dành cho khách hàng mới");
            }
        } else if ("FIRST_ORDER".equals(v.getScope())) {
            Long count = orderRepository.countByUserId(userId);
            if (count > 0) {
                throw new RuntimeException("Voucher chỉ áp dụng cho đơn hàng đầu tiên");
            }
        } else if ("LOYALTY".equals(v.getScope())) {
            Long count = orderRepository.countByUserId(userId);
            Double totalSpent = orderRepository.sumTotalByUserIdAndStatus(userId, "DELIVERED");
            if (count < 8 || totalSpent == null || totalSpent < 100000000) {
                throw new RuntimeException("Voucher chỉ dành cho khách hàng thân thiết (>= 8 đơn & > 100.000.000đ)");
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

    @Transactional
    public void saveVoucher(Long userId, Long voucherId) {
        Voucher v = voucherRepo.findById(voucherId)
                .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        if (Boolean.TRUE.equals(v.getIsRankVoucher())) {
            throw new RuntimeException("Voucher thành viên hạng sẽ được hệ thống tặng tự động hàng tháng, không thể tự lưu.");
        }
        validateVoucher(userId, v);
        if (userVoucherRepo.existsByUserIdAndVoucherId(userId, voucherId)) {
            throw new RuntimeException("Đã lưu voucher");
        }
        UserVoucher uv = new UserVoucher();
        uv.setUserId(userId);
        uv.setVoucherId(voucherId);
        uv.setIsUsed(false);
        userVoucherRepo.save(uv);
    }

    public List<Voucher> getMyVoucher(Long userId) {
        List<UserVoucher> list = userVoucherRepo.findByUserIdAndIsUsedFalse(userId);
        return list.stream()
                .map(uv -> voucherRepo.findById(uv.getVoucherId()).orElse(null))
                .filter(Objects::nonNull)
                .toList();
    }

    public double calculateDiscount(Voucher v, double total) {
        if ("PERCENT".equals(v.getDiscountType())) {
            double discount = total * v.getDiscount() / 100;
            if (v.getMaxDiscount() != null) {
                discount = Math.min(discount, v.getMaxDiscount());
            }
            return discount;
        } else {
            return v.getDiscount();
        }
    }

    public double applyVoucher(Long userId, Long voucherId, String code, double total, List<CartItemDTO> cartItems) {
        Voucher v = null;
        if (voucherId != null) {
            v = voucherRepo.findById(voucherId)
                    .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        } else if (code != null) {
            v = voucherRepo.findByCodeAndDeletedFalse(code)
                    .orElseThrow(() -> new RuntimeException("Voucher không tồn tại"));
        } else {
            throw new RuntimeException("Phải cung cấp voucher ID hoặc mã");
        }

        validateVoucher(userId, v);
        if (total < v.getMinOrder()) {
            throw new RuntimeException("Đơn hàng chưa đạt giá trị tối thiểu");
        }
        if (!Boolean.TRUE.equals(v.getIsRankVoucher()) && isVoucherUsedByUser(userId, v.getId())) {
            throw new RuntimeException("Voucher đã được sử dụng");
        }
        if (cartItems != null && !cartItems.isEmpty()) {
            validateSpecialConditions(v, cartItems);
        }
        if ("FREE_SHIP".equals(v.getApplicationType())) {
            return 0;
        }
        return calculateDiscount(v, total);
    }

    @Transactional
    public void markVoucherUsed(Long userId, Long voucherId) {
        Voucher v = voucherRepo.findById(voucherId).orElse(null);
        if (v == null) return;

        if (Boolean.TRUE.equals(v.getIsRankVoucher())) {
            Optional<UserVoucher> uvOpt = userVoucherRepo.findByUserIdAndVoucherId(userId, voucherId);
            if (uvOpt.isPresent()) {
                UserVoucher uv = uvOpt.get();
                String currentMonth = getCurrentMonth();

                if (!currentMonth.equals(uv.getUsageMonth())) {
                    uv.setMonthlyUsageCount(0);
                    uv.setUsageMonth(currentMonth);
                }

                int newCount = (uv.getMonthlyUsageCount() != null ? uv.getMonthlyUsageCount() : 0) + 1;
                uv.setMonthlyUsageCount(newCount);
                uv.setUsedAt(LocalDateTime.now());

                int maxPerMonth = v.getMaxUsagePerUserPerMonth() != null ? v.getMaxUsagePerUserPerMonth() : 5;
                uv.setIsUsed(newCount >= maxPerMonth);

                userVoucherRepo.save(uv);
                voucherRepo.incrementUsed(voucherId);
            }
        } else {
            if (!isVoucherUsedByUser(userId, voucherId)) {
                UserVoucher uv = userVoucherRepo.findByUserIdAndVoucherId(userId, voucherId)
                        .orElseGet(() -> {
                            UserVoucher newUv = new UserVoucher();
                            newUv.setUserId(userId);
                            newUv.setVoucherId(voucherId);
                            newUv.setIsUsed(false);
                            return newUv;
                        });
                uv.setIsUsed(true);
                uv.setUsedAt(LocalDateTime.now());
                userVoucherRepo.save(uv);
                voucherRepo.incrementUsed(voucherId);
            }
        }
    }

    @Transactional
    public void unmarkVoucherUsed(Long userId, Long voucherId) {
        Voucher v = voucherRepo.findById(voucherId).orElse(null);
        if (v == null) return;

        if (Boolean.TRUE.equals(v.getIsRankVoucher())) {
            Optional<UserVoucher> uvOpt = userVoucherRepo.findByUserIdAndVoucherId(userId, voucherId);
            if (uvOpt.isPresent()) {
                UserVoucher uv = uvOpt.get();
                int currentCount = uv.getMonthlyUsageCount() != null ? uv.getMonthlyUsageCount() : 0;
                if (currentCount > 0) {
                    uv.setMonthlyUsageCount(currentCount - 1);
                    uv.setIsUsed(false);
                    userVoucherRepo.save(uv);
                    voucherRepo.decrementUsed(voucherId);
                }
            }
        } else {
            userVoucherRepo.findByUserIdAndVoucherId(userId, voucherId).ifPresent(uv -> {
                if (Boolean.TRUE.equals(uv.getIsUsed())) {
                    uv.setIsUsed(false);
                    uv.setUsedAt(null);
                    userVoucherRepo.save(uv);
                    voucherRepo.decrementUsed(voucherId);
                }
            });
        }
    }

    private void validateSpecialConditions(Voucher v, List<CartItemDTO> cartItems) {
        if ("BRAND".equals(v.getTargetType())) {
            boolean hasBrand = cartItems.stream()
                    .anyMatch(item -> item.getBrandId() != null && item.getBrandId().equals(v.getTargetId()));
            if (!hasBrand) {
                throw new RuntimeException("Voucher chỉ áp dụng cho sản phẩm của thương hiệu này");
            }
        } else if ("CATEGORY".equals(v.getTargetType())) {
            boolean hasCategory = cartItems.stream()
                    .anyMatch(item -> item.getCategoryId() != null && item.getCategoryId().equals(v.getTargetId()));
            if (!hasCategory) {
                throw new RuntimeException("Voucher chỉ áp dụng cho danh mục sản phẩm này");
            }
        } else if ("PRODUCT".equals(v.getVoucherType())) {
            boolean hasProduct = cartItems.stream()
                    .anyMatch(item -> item.getProductId() != null && item.getProductId().equals(v.getTargetId()));
            if (!hasProduct) {
                throw new RuntimeException("Voucher chỉ áp dụng cho sản phẩm cụ thể này");
            }
        }
    }

    @Transactional
    public void giftVoucherToUser(Long userId, Long voucherId) {
        if (userVoucherRepo.existsByUserIdAndVoucherId(userId, voucherId)) {
            return;
        }
        Voucher v = voucherRepo.findById(voucherId).orElse(null);
        if (v != null && v.getStatus()) {
            UserVoucher uv = new UserVoucher();
            uv.setUserId(userId);
            uv.setVoucherId(voucherId);
            uv.setIsUsed(false);
            userVoucherRepo.save(uv);

            voucherRepo.incrementUsed(voucherId);
        }
    }

    public List<Voucher> findPrivateVouchersForProduct(Long productId) {
        return voucherRepo.findAll().stream()
                .filter(v -> v.getIsPublic() != null && !v.getIsPublic())
                .filter(v -> "PRODUCT".equals(v.getVoucherType()) && Objects.equals(v.getTargetId(), productId))
                .toList();
    }

    public Optional<Voucher> findBestPrivateVoucherForProduct(Long userId, Long productId) {
        List<UserVoucher> userVouchers = userVoucherRepo.findByUserIdAndIsUsedFalse(userId);
        return userVouchers.stream()
                .map(uv -> voucherRepo.findById(uv.getVoucherId()).orElse(null))
                .filter(Objects::nonNull)
                .filter(v -> v.getIsPublic() != null && !v.getIsPublic()
                        && "PRODUCT".equals(v.getVoucherType())
                        && Objects.equals(v.getTargetId(), productId))
                .filter(v -> v.getStatus()
                        && (v.getStartDate() == null || !v.getStartDate().isAfter(LocalDateTime.now()))
                        && (v.getEndDate() == null || !v.getEndDate().isBefore(LocalDateTime.now())))
                .max(Comparator.comparingDouble(Voucher::getDiscount));
    }

    public boolean userHasPrivateVoucherForProduct(Long userId, Long productId) {

        List<UserVoucher> userVouchers = userVoucherRepo.findByUserId(userId);
        return userVouchers.stream()
                .map(uv -> voucherRepo.findById(uv.getVoucherId()).orElse(null))
                .filter(Objects::nonNull)
                .anyMatch(v -> v.getIsPublic() != null && !v.getIsPublic()
                        && "PRODUCT".equals(v.getVoucherType())
                        && Objects.equals(v.getTargetId(), productId));
    }

    private String generatePrivateVoucherCode() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        Random random = new Random();
        StringBuilder sb = new StringBuilder("DEAL-");
        for (int i = 0; i < 6; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }

    @Transactional
    public Voucher createPrivateVoucherForProduct(Long userId, Long productId, int discountPercent) {
        String code;
        int attempts = 0;
        do {
            code = generatePrivateVoucherCode();
            attempts++;
        } while (voucherRepo.findByCodeAndDeletedFalse(code).isPresent() && attempts < 10);

        String productName = productRepository.findById(productId)
                .map(p -> p.getName())
                .orElse("Sản phẩm #" + productId);
        String shortName = productName.length() > 40 ? productName.substring(0, 40) + "..." : productName;

        Voucher v = new Voucher();
        v.setCode(code);
        v.setName("Ưu đãi riêng " + discountPercent + "% - " + shortName);
        v.setDiscount((double) discountPercent);
        v.setDiscountType("PERCENT");
        v.setMinOrder(0.0);
        v.setQuantity(1);
        v.setUsed(0);
        v.setStartDate(LocalDateTime.now());
        v.setEndDate(LocalDateTime.now().plusDays(7));
        v.setStatus(true);
        v.setIsPublic(false);
        v.setVoucherType("PRODUCT");
        v.setTargetId(productId);
        voucherRepo.save(v);

        UserVoucher uv = new UserVoucher();
        uv.setUserId(userId);
        uv.setVoucherId(v.getId());
        uv.setIsUsed(false);
        userVoucherRepo.save(uv);

        return v;
    }

    @Transactional
    public void giftMonthlyRankVouchers(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || user.isDeleted() || user.getMembershipRank() == null) {
            return;
        }

        String rank = user.getMembershipRank().toUpperCase();
        if ("BRONZE".equals(rank)) {
            return;
        }

        List<Voucher> rankVouchers = voucherRepo.findActiveRankVouchersByRank(rank);

        if (rankVouchers.isEmpty()) {
            log.warn("[Membership] Không tìm thấy voucher hạng {} nào trong DB. " +
                     "Vui lòng tạo voucher với isRankVoucher=true và requiredRank={} trong trang Admin.", rank, rank);
            return;
        }

        String currentMonth = getCurrentMonth();

        for (Voucher v : rankVouchers) {
            Optional<UserVoucher> uvOpt = userVoucherRepo.findByUserIdAndVoucherId(userId, v.getId());

            if (uvOpt.isPresent()) {
                UserVoucher uv = uvOpt.get();
                if (!currentMonth.equals(uv.getUsageMonth())) {
                    uv.setMonthlyUsageCount(0);
                    uv.setUsageMonth(currentMonth);
                    uv.setIsUsed(false);
                    userVoucherRepo.save(uv);
                    log.info("[Membership] Reset monthly rank voucher '{}' cho user {} (hạng {}).", v.getCode(), userId, rank);
                } else {
                    log.debug("[Membership] User {} đã có voucher {} cho tháng {}.", userId, v.getCode(), currentMonth);
                }
            } else {
                UserVoucher uv = new UserVoucher();
                uv.setUserId(userId);
                uv.setVoucherId(v.getId());
                uv.setIsUsed(false);
                uv.setMonthlyUsageCount(0);
                uv.setUsageMonth(currentMonth);
                uv.setSavedAt(LocalDateTime.now());
                userVoucherRepo.save(uv);
                log.info("[Membership] Tặng rank voucher '{}' cho user {} (hạng {}) lần đầu.", v.getCode(), userId, rank);
            }
        }
    }
}