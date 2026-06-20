package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "order_items")
@Data
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    @JsonIgnore
    private Order order;

    private Long productId;
    private Long variantId;
    private String productName;
    private Integer ram;
    private Integer rom;
    private String color;
    private Double price;
    private Integer quantity;
    private String image;
}