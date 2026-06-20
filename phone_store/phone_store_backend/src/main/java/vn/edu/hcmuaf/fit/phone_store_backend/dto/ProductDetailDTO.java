package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProductDetailDTO {
    private Long id;
    private String name;
    private String description;
    private Double price;
    private Double discountPrice;
    private String image;
    private Double rating;

    private String screen;
    private String processor;
    private String camera;
    private String battery;
    private String brandName;
    private String categoryName;
    private List<ProductVariantDTO> variants;
    private List<String> galleryImages;
    private Double commonDiscountPrice;
    private Integer commonDiscountPercent;
    private Double personalDiscountPrice;
    private Integer personalDiscountPercent;
}