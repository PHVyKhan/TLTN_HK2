package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Voucher;

import java.util.List;
import java.util.Optional;

public interface VoucherRepository extends JpaRepository<Voucher, Long> {
    Optional<Voucher> findByCodeAndDeletedFalse(String code);

    @Query("SELECT v FROM Voucher v WHERE v.status = true AND COALESCE(v.deleted, false) = false AND (v.isPublic IS NULL OR v.isPublic = true)")
    List<Voucher> findByStatusTrueAndIsPublicTrue();

    @Query("SELECT v FROM Voucher v WHERE v.status = true AND COALESCE(v.deleted, false) = false AND v.voucherType = :type AND (v.isPublic IS NULL OR v.isPublic = true)")
    List<Voucher> findByStatusTrueAndVoucherTypeAndIsPublicTrue(@Param("type") String voucherType);

    @Query("SELECT v FROM Voucher v WHERE " +
            "(:code IS NULL OR LOWER(v.code) LIKE LOWER(CONCAT('%', COALESCE(:code, ''), '%'))) AND " +
            "(:applicationType IS NULL OR " +
            "  ((:applicationType = 'ORDER' AND (v.applicationType = 'ORDER' OR v.voucherType = 'GENERAL')) OR " +
            "   (:applicationType = 'FREE_SHIP' AND (v.applicationType = 'FREE_SHIP' OR v.voucherType = 'FREE_SHIP')) OR " +
            "   (:applicationType = 'PRODUCT' AND (v.applicationType = 'PRODUCT' OR v.voucherType IN ('BRAND', 'CATEGORY', 'PRODUCT'))))" +
            ") AND " +
            "COALESCE(v.deleted, false) = :deleted AND " +
            "(:isPublic IS NULL OR v.isPublic = :isPublic)")
    Page<Voucher> filterVouchers(@Param("code") String code,
                                 @Param("applicationType") String applicationType,
                                 @Param("deleted") Boolean deleted,
                                 @Param("isPublic") Boolean isPublic,
                                 Pageable pageable);

    @Modifying
    @Query("UPDATE Voucher v SET v.used = COALESCE(v.used, 0) + 1 " +
           "WHERE v.id = :id AND (v.quantity IS NULL OR COALESCE(v.used, 0) < v.quantity)")
    int incrementUsed(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Voucher v SET v.used = GREATEST(COALESCE(v.used, 0) - 1, 0) WHERE v.id = :id")
    void decrementUsed(@Param("id") Long id);

    @Query("SELECT v FROM Voucher v WHERE v.isRankVoucher = true " +
           "AND v.requiredRank = :rank " +
           "AND v.status = true " +
           "AND COALESCE(v.deleted, false) = false " +
           "AND (v.endDate IS NULL OR v.endDate > CURRENT_TIMESTAMP)")
    List<Voucher> findActiveRankVouchersByRank(@Param("rank") String rank);
}

