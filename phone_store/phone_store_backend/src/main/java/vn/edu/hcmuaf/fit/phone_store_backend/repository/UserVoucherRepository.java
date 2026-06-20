package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.UserVoucher;

import java.util.List;
import java.util.Optional;

public interface UserVoucherRepository extends JpaRepository<UserVoucher, Long> {
    boolean existsByUserIdAndVoucherId(Long userId, Long voucherId);
    List<UserVoucher> findByUserIdAndIsUsedFalse(Long userId);
    Optional<UserVoucher> findByUserIdAndVoucherId(Long userId, Long voucherId);
    boolean existsByUserIdAndVoucherIdAndIsUsedTrue(Long userId, Long voucherId);
    List<UserVoucher> findByUserId(Long userId);

    List<UserVoucher> findByUserIdAndVoucherIdAndIsUsedFalse(Long userId, Long voucherId);
    long countByUserIdAndVoucherIdAndSavedAtAfter(Long userId, Long voucherId, java.time.LocalDateTime thresholdDate);

    long countByUserIdAndVoucherIdAndIsUsedTrueAndUsedAtAfter(Long userId, Long voucherId, java.time.LocalDateTime usedAtThreshold);

    @Modifying
    @Transactional
    void deleteByVoucherId(Long voucherId);

    @Query("SELECT uv FROM UserVoucher uv WHERE uv.userId = :userId AND uv.voucherId = :voucherId")
    Optional<UserVoucher> findByUserIdAndVoucherIdSingle(@Param("userId") Long userId, @Param("voucherId") Long voucherId);

    @Modifying
    @Transactional
    @Query("UPDATE UserVoucher uv SET uv.monthlyUsageCount = 0, uv.usageMonth = :currentMonth, uv.isUsed = false " +
           "WHERE uv.usageMonth IS NOT NULL AND uv.usageMonth <> :currentMonth")
    int resetMonthlyUsageForNewMonth(@Param("currentMonth") String currentMonth);
}
