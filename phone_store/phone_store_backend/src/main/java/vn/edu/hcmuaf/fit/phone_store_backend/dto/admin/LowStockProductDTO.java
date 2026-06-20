package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LowStockProductDTO {
    private Long productId;
    private Long variantId;
    private String productName;
    private String color;
    private Integer ram;
    private Integer rom;
    private Integer stock;
    private String image;
}

