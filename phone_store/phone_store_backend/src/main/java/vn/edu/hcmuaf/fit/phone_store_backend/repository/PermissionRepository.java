package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Permission;

public interface PermissionRepository extends JpaRepository<Permission, Long> {
}