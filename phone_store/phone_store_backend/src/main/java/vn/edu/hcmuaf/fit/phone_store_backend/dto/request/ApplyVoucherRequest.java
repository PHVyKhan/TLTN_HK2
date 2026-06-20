package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.CartItemDTO;

import java.util.List;

@Data
public class ApplyVoucherRequest {
    private Long voucherId;
    private String code;
    private double total;
    private List<CartItemDTO> items;
}
