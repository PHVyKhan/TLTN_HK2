package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
public class ProductVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer ram;
    private Integer rom;
    private String color;

    private Double price;
    private Double originalPrice;

    private Integer stock;
    private String image;
    private java.time.LocalDateTime deletedAt;

    @Version
    private Integer version;

    @ManyToOne
    @JoinColumn(name = "product_id")
    private Product product;
}