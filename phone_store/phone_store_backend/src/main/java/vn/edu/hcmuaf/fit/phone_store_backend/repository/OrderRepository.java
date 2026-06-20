package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    @EntityGraph(attributePaths = {"items"})
    Optional<Order> findById(Long id);

    @EntityGraph(attributePaths = {"items"})
    Optional<Order> findByOrderCode(String orderCode);
    @EntityGraph(attributePaths = {"items"})
    Page<Order> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = {"items"})
    Page<Order> findByUserIdAndOrderStatusOrderByCreatedAtDesc(Long userId, String orderStatus, Pageable pageable);

    @Query("SELECT COUNT(o) > 0 FROM Order o JOIN o.items i WHERE o.userId = :userId AND i.productId = :productId AND o.orderStatus = 'DELIVERED'")
    boolean existsByUserIdAndProductIdAndOrderStatusDelivered(
        @Param("userId") Long userId,
        @Param("productId") Long productId
    );

    Page<Order> findByOrderStatusOrderByCreatedAtDesc(String orderStatus, Pageable pageable);

    @Query("SELECT o FROM Order o ORDER BY o.createdAt DESC")
    Page<Order> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("SELECT COUNT(o) FROM Order o WHERE o.userId = :userId")
    Long countByUserId(@Param("userId") Long userId);

    @Query("SELECT COALESCE(SUM(o.total), 0) FROM Order o WHERE o.userId = :userId AND o.orderStatus = :status")
    Double sumTotalByUserIdAndStatus(@Param("userId") Long userId, @Param("status") String status);

    Page<Order> findByPaymentStatusOrderByCreatedAtDesc(String paymentStatus, Pageable pageable);

    @Query("SELECT o FROM Order o WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate ORDER BY o.createdAt DESC")
    Page<Order> findByDateRange(
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable);

    @Query("SELECT o FROM Order o WHERE o.total >= :minTotal AND o.total <= :maxTotal ORDER BY o.createdAt DESC")
    Page<Order> findByTotalRange(
            @Param("minTotal") Double minTotal,
            @Param("maxTotal") Double maxTotal,
            Pageable pageable);

    @EntityGraph(attributePaths = {"items"})
    @Query("SELECT o FROM Order o WHERE " +
            "(:status IS NULL OR o.orderStatus = :status) AND " +
            "(:paymentStatus IS NULL OR o.paymentStatus = :paymentStatus) AND " +
            "(:startDate IS NULL OR o.createdAt >= :startDate) AND " +
            "(:endDate IS NULL OR o.createdAt <= :endDate) AND " +
            "(:minTotal IS NULL OR o.total >= :minTotal) AND " +
            "(:maxTotal IS NULL OR o.total <= :maxTotal) AND " +
            "(:keyword IS NULL OR o.orderCode LIKE CONCAT('%', :keyword, '%') OR o.fullName LIKE CONCAT('%', :keyword, '%') OR o.phone LIKE CONCAT('%', :keyword, '%')) " +
            "ORDER BY o.createdAt DESC")
    Page<Order> findWithFilters(
            @Param("status") String status,
            @Param("paymentStatus") String paymentStatus,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            @Param("minTotal") Double minTotal,
            @Param("maxTotal") Double maxTotal,
            @Param("keyword") String keyword,
            Pageable pageable);
    @EntityGraph(attributePaths = {"items"})
    @Query("SELECT o FROM Order o WHERE o.paymentMethod = 'VNPAY' " +
           "AND o.paymentStatus = 'PENDING' " +
           "AND o.paymentExpiredAt IS NOT NULL " +
           "AND o.paymentExpiredAt < :now")
    List<Order> findExpiredVnpayOrders(@Param("now") LocalDateTime now);

    @Query("SELECT MAX(o.deliveredAt) FROM Order o WHERE o.userId = :userId AND o.orderStatus = 'DELIVERED'")
    LocalDateTime findLastDeliveredAtByUserId(@Param("userId") Long userId);

    @Query("SELECT COUNT(o) FROM Order o WHERE o.userId = :userId AND o.orderStatus = :orderStatus")
    long countByUserIdAndOrderStatus(@Param("userId") Long userId, @Param("orderStatus") String orderStatus);
}

