package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class AdminProductDTO {
    private Long id;
    private String name;
    private String description;
    private Double price;
    private Double discountPrice;
    private String image;
    private Double rating;
    private Integer sold;
    private Integer totalStock;
    private String screen;
    private String processor;
    private String camera;
    private String battery;
    private Boolean active;
    private Long brandId;
    private Long categoryId;
    private String brandName;
    private String categoryName;
    private List<AdminProductVariantDTO> variants;
    private List<String> galleryImages;
    private LocalDateTime deletedAt;
}
