package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import lombok.Data;
import java.time.LocalDate;

@Data
public class UserProfileDTO {
    private String fullName;
    private String email;
    private String phone;
    private String address;
    private String gender;
    private LocalDate birthDate;
    private Integer loyaltyPoints;
    private String membershipRank;
}

