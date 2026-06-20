package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProductDTO {
    private Long id;
    private String name;
    private Double price;
    private Double discountPrice;
    private Integer discountPercent;
    private String image;
    private Double rating;
    private Integer sold;
    private String brandName;
    private String categoryName;
    private Integer totalStock;
    private Double commonDiscountPrice;
    private Integer commonDiscountPercent;
    private Double personalDiscountPrice;
    private Integer personalDiscountPercent;
}
