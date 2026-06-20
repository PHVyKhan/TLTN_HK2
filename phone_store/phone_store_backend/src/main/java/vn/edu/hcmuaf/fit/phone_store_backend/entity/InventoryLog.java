package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_logs")
@Data
public class InventoryLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long variantId;

    @ManyToOne
    @JoinColumn(name = "staff_id")
    private User staff;

    private Integer quantityChange;
    private String reason;
    private LocalDateTime createdAt = LocalDateTime.now();
}
