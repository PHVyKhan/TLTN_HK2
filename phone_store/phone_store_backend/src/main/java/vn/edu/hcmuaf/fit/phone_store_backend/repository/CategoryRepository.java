package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Category;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    @org.springframework.data.jpa.repository.Query("SELECT c FROM Category c WHERE c.deleted IS NULL OR c.deleted = false")
    List<Category> findByDeletedFalse();

    @org.springframework.data.jpa.repository.Query("SELECT c FROM Category c WHERE c.id = :id AND (c.deleted IS NULL OR c.deleted = false)")
    Optional<Category> findByIdAndDeletedFalse(@org.springframework.data.repository.query.Param("id") Long id);
}