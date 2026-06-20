package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TopCustomerDTO {
    private Long userId;
    private String fullName;
    private String email;
    private Long ordersCount;
    private Double totalSpent;
    private String membershipRank;
}

