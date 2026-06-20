package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.PromotionalSetting;

import java.util.Optional;
import java.util.List;

@Repository
public interface PromotionalSettingRepository extends JpaRepository<PromotionalSetting, Long> {
    @Query("SELECT p FROM PromotionalSetting p WHERE p.isActive = true AND COALESCE(p.isDeleted, false) = false AND (p.startDate IS NULL OR p.startDate <= CURRENT_TIMESTAMP) AND (p.endDate IS NULL OR p.endDate >= CURRENT_TIMESTAMP)")
    List<PromotionalSetting> findActivePromotions();

    @Query("SELECT p FROM PromotionalSetting p WHERE COALESCE(p.isDeleted, false) = false")
    Page<PromotionalSetting> findAllNotDeleted(Pageable pageable);

    @Query("SELECT p FROM PromotionalSetting p WHERE p.id = :id AND COALESCE(p.isDeleted, false) = false")
    Optional<PromotionalSetting> findByIdNotDeleted(@Param("id") Long id);

    @Query("SELECT p FROM PromotionalSetting p WHERE p.isDeleted = true")
    Page<PromotionalSetting> findAllDeleted(Pageable pageable);
}
