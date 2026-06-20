package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ProductGalleryImage;

import java.util.List;

public interface ProductGalleryImageRepository extends JpaRepository<ProductGalleryImage, Long> {
    List<ProductGalleryImage> findByProductIdOrderBySortOrderAsc(Long productId);
    void deleteByProductId(Long productId);
}
