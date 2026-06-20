package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class OrderItemRequest {
    private Long productId;
    private Long variantId;
    private String name;
    private Integer ram;
    private Integer rom;
    private String color;
    private Double price;
    private Integer quantity;
    private String image;

}