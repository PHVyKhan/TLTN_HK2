package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CartItemDTO {
    private Long productId;
    private Long variantId;
    private String name;
    private Double price;
    private Integer quantity;
    private String image;
    private Integer ram;
    private Integer rom;
    private String color;
    private Integer stock;
    private Long brandId;
    private Long categoryId;
    private Double originalPrice;
    private Integer discountPercent;
    private String discountSource;
}