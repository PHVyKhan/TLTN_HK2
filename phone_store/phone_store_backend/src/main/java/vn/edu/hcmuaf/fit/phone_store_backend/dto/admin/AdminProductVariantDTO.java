package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;

@Data
public class AdminProductVariantDTO {
    private Long id;
    private Integer ram;
    private Integer rom;
    private String color;
    private Double price;
    private Double originalPrice;
    private Integer stock;
    private String image;
    private java.time.LocalDateTime deletedAt;
    private String productName;
}

