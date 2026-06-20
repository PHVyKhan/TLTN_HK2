package vn.edu.hcmuaf.fit.phone_store_backend.dto;
import lombok.Data;

@Data
public class OrderItemDTO {
    private Long id;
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