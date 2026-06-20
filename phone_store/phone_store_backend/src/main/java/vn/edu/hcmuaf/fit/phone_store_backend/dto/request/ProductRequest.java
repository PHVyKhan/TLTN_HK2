package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class ProductRequest {
    private String name;
    private String description;
    private String image;
    private String screen;
    private String processor;
    private String camera;
    private String battery;
    private Long brandId;
    private Long categoryId;
    private List<ProductVariantRequest> variants;
    private List<String> galleryImages;

    private Double price;
    private Double originalPrice;
    private Integer ram;
    private Integer rom;
    private Integer stock;
    private String color;
}