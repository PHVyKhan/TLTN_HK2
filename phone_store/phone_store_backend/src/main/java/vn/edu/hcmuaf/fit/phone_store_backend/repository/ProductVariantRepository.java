package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ProductVariant;

import java.util.List;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {
    List<ProductVariant> findByProductId(Long productId);

    @Query("SELECT v FROM ProductVariant v WHERE v.deletedAt IS NOT NULL")
    org.springframework.data.domain.Page<ProductVariant> findDeletedVariants(
            org.springframework.data.domain.Pageable pageable);

    @Modifying
    @Transactional
    void deleteByProductId(Long productId);

    @Modifying
    @Query("UPDATE ProductVariant v SET v.stock = v.stock - :qty " +
           "WHERE v.id = :variantId AND v.stock >= :qty")
    int decrementStock(@Param("variantId") Long variantId, @Param("qty") int qty);

    @Modifying
    @Query("UPDATE ProductVariant v SET v.stock = v.stock + :qty WHERE v.id = :variantId")
    void incrementStock(@Param("variantId") Long variantId, @Param("qty") int qty);
}
