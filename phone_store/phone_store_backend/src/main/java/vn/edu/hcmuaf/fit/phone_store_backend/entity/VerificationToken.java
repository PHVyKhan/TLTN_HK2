package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
public class VerificationToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String token;
    private LocalDateTime expiryTime;
    private boolean used = false;

    @ManyToOne
    private User user;
}
