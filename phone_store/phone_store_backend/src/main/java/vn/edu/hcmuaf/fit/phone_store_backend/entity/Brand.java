package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Data
public class Brand {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String logo;

    private Boolean deleted = false;
    private LocalDateTime deletedAt;

    @OneToMany(mappedBy = "brand")
    private List<Product> products;
}