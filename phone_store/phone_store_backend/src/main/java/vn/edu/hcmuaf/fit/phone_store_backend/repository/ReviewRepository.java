package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ReviewFilterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Review;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByOrderId(Long orderId);
    boolean existsByOrderIdAndProductId(Long orderId, Long productId);
    @Query("SELECT r FROM Review r WHERE " +
            "COALESCE(r.isDeleted, false) = false AND " +
            "(:#{#filter.productId} IS NULL OR r.productId = :#{#filter.productId}) AND " +
            "(:#{#filter.rating} IS NULL OR r.rating = :#{#filter.rating}) AND " +
            "(:isProductPage = false OR COALESCE(r.approved, false) = true) AND " +
            "( (:#{#filter.hidden} IS NULL AND :isProductPage = false) OR " +
            "  (COALESCE(r.hidden, false) = COALESCE(:#{#filter.hidden}, false)) ) AND " +
            "(:#{#filter.keyword} IS NULL OR :#{#filter.keyword} = '' OR " +
            " LOWER(r.comment) LIKE LOWER(CONCAT('%', :#{#filter.keyword}, '%')) OR " +
            " r.userId IN (SELECT u.id FROM User u WHERE LOWER(u.fullName) LIKE LOWER(CONCAT('%', :#{#filter.keyword}, '%'))) OR " +
            " r.productId IN (SELECT p.id FROM Product p WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :#{#filter.keyword}, '%')))) ")
    Page<Review> filterReviews(@Param("filter") ReviewFilterRequest filter, @Param("isProductPage") boolean isProductPage, Pageable pageable);

    @Query("SELECT r FROM Review r WHERE r.productId = :productId " +
            "AND COALESCE(r.isDeleted, false) = false " +
            "AND COALESCE(r.hidden, false) = false " +
            "AND COALESCE(r.approved, false) = true")
    List<Review> findByProductIdAndApprovedTrue(@Param("productId") Long productId);

    Page<Review> findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(Long userId, Pageable pageable);

    @Query("SELECT r FROM Review r WHERE COALESCE(r.isDeleted, false) = true ORDER BY r.deletedAt DESC")
    Page<Review> findDeletedReviews(Pageable pageable);
}

