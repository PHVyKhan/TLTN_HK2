package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(unique = true)
    private String email;

    private String password;
    private String fullName;
    private String phone;

    private String address;
    private String gender;
    private LocalDate birthDate;

    private boolean enabled = false;
    private boolean deleted = false;
    private LocalDateTime deletedAt;
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "role_id")
    private Role role;

    @Column(name = "loyalty_points", columnDefinition = "INT DEFAULT 0")
    private Integer loyaltyPoints = 0;

    @Column(name = "membership_rank", columnDefinition = "VARCHAR(50) DEFAULT 'BRONZE'")
    private String membershipRank = "BRONZE";

    @Column(name = "role_changed_at")
    private LocalDateTime roleChangedAt;
}
