package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Brand;

import java.util.List;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand, Long> {
    @org.springframework.data.jpa.repository.Query("SELECT b FROM Brand b WHERE b.deleted IS NULL OR b.deleted = false")
    List<Brand> findByDeletedFalse();

    @org.springframework.data.jpa.repository.Query("SELECT b FROM Brand b WHERE b.id = :id AND (b.deleted IS NULL OR b.deleted = false)")
    Optional<Brand> findByIdAndDeletedFalse(@org.springframework.data.repository.query.Param("id") Long id);
}