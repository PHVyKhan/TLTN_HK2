package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProductVariantDTO {
    private Long id;
    private Integer ram;
    private Integer rom;
    private String color;
    private Double price;
    private Double originalPrice;
    private Integer stock;
    private String image;
}