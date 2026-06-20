package vn.edu.hcmuaf.fit.phone_store_backend.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "product_gallery_image")
@Data
public class ProductGalleryImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long productId;

    @Column(columnDefinition = "TEXT")
    private String imageUrl;

    private Integer sortOrder = 0;
}
