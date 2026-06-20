package vn.edu.hcmuaf.fit.phone_store_backend.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.UserFilterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("SELECT u FROM User u WHERE u.email = :email AND u.deleted = false")
    Optional<User> findByEmail(String email);
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.role r LEFT JOIN FETCH r.permissions WHERE u.email = :email AND u.deleted = false")
    Optional<User> findByEmailWithRoleAndPermissions(@Param("email") String email);

    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.email = :email AND u.deleted = false")
    boolean existsByEmail(String email);
    @Query("SELECT COUNT(u) > 0 FROM User u WHERE u.phone = :phone AND u.deleted = false")
    boolean existsByPhone(String phone);

    @Query("SELECT u FROM User u WHERE u.deleted = false AND " +
            "(:#{#filter.keyword} IS NULL OR LOWER(u.email) LIKE %:#{#filter.keyword}% OR LOWER(u.fullName) LIKE %:#{#filter.keyword}% OR u.phone LIKE %:#{#filter.keyword}%) AND " +
            "(:#{#filter.enabled} IS NULL OR u.enabled = :#{#filter.enabled}) AND " +
            "(:#{#filter.role} IS NULL OR u.role.name = :#{#filter.role})")
    Page<User> filterUsers(@Param("filter") UserFilterRequest filter, Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.role.name != 'USER' AND u.deleted = false AND " +
            "(:keyword IS NULL OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR u.phone LIKE CONCAT('%', :keyword, '%'))")
    Page<User> filterStaff(@Param("keyword") String keyword, Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.role.name != 'USER' AND u.deleted = true AND " +
            "(:keyword IS NULL OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR u.phone LIKE CONCAT('%', :keyword, '%'))")
    Page<User> filterDeletedStaff(@Param("keyword") String keyword, Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.deleted = true AND " +
            "(:#{#filter.keyword} IS NULL OR LOWER(u.email) LIKE %:#{#filter.keyword}% OR LOWER(u.fullName) LIKE %:#{#filter.keyword}% OR u.phone LIKE %:#{#filter.keyword}%)")
    Page<User> filterDeletedUsers(@Param("filter") UserFilterRequest filter, Pageable pageable);

    @Query("SELECT u.id FROM User u WHERE u.deleted = false AND u.enabled = true")
    java.util.List<Long> findAllActiveUserIds();
}