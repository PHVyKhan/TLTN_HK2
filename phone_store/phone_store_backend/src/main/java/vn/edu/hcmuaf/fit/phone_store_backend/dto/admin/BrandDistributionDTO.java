package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BrandDistributionDTO {
    private String brand;
    private Long sales;
}

