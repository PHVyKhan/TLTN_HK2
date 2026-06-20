package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Product;

import java.time.LocalDateTime;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    @Override
    @EntityGraph(attributePaths = {"brand", "category"})
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    List<Product> findByBrandId(Long brandId, Pageable pageable);
    @Query("""
        SELECT p FROM Product p
        WHERE REPLACE(LOWER(p.name), ' ', '') LIKE %:keyword%
    """)
    List<Product> searchIgnoreSpace(@Param("keyword") String keyword, Pageable pageable);
    @Modifying
    @Query("UPDATE Product p SET p.rating = (SELECT AVG(r.rating) FROM Review r WHERE r.productId = :productId) WHERE p.id = :productId")
    void updateAverageRating(@Param("productId") Long productId);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("SELECT p FROM Product p WHERE p.active = true")
    Page<Product> findAllActive(Pageable pageable);

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.variants LEFT JOIN FETCH p.brand WHERE p.active IS NULL OR p.active = true")
    List<Product> findAllActiveForAI();

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.variants LEFT JOIN FETCH p.brand WHERE p.id IN :ids")
    List<Product> findByIdsWithVariantsAndBrand(@Param("ids") List<Long> ids);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("SELECT p FROM Product p WHERE " +
            "(:categoryId IS NULL OR p.category.id = :categoryId) AND " +
            "(:brandId IS NULL OR p.brand.id = :brandId) AND " +
            "(:keyword IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', COALESCE(:keyword, ''), '%'))) AND " +
            "(p.active IS NULL OR p.active = true)")
    Page<Product> filterProductsAdmin(@Param("categoryId") Long categoryId,
                                      @Param("brandId") Long brandId,
                                      @Param("keyword") String keyword,
                                      Pageable pageable);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("SELECT p FROM Product p WHERE " +
            "(:categoryId IS NULL OR p.category.id = :categoryId) AND " +
            "(:brandId IS NULL OR p.brand.id = :brandId) AND " +
            "(:keyword IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', COALESCE(:keyword, ''), '%'))) AND " +
            "(p.active = false)")
    Page<Product> filterDeletedProductsAdmin(@Param("categoryId") Long categoryId,
                                             @Param("brandId") Long brandId,
                                             @Param("keyword") String keyword,
                                             Pageable pageable);

    @Query("SELECT p, SUM(oi.quantity) as totalQty " +
            "FROM OrderItem oi " +
            "JOIN oi.order o " +
            "JOIN Product p ON oi.productId = p.id " +
            "WHERE o.orderStatus = 'DELIVERED' " +
            "AND o.createdAt BETWEEN :from AND :to " +
            "GROUP BY p.id, p.name, p.image, p.price, p.discountPrice, p.sold, p.rating " +
            "ORDER BY totalQty DESC")
    List<Object[]> findTopSellingProductsBetween(@Param("from") LocalDateTime from,
                                                 @Param("to") LocalDateTime to,
                                                 Pageable pageable);
}