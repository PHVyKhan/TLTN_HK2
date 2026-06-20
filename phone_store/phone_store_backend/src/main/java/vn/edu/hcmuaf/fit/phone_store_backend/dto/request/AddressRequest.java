package vn.edu.hcmuaf.fit.phone_store_backend.dto.request;

import lombok.Data;

@Data
public class AddressRequest {
    private String receiverName;
    private String receiverPhone;
    private String provinceId;
    private String districtId;
    private String wardCode;
    private String provinceName;
    private String districtName;
    private String wardName;
    private String addressDetail;
    private boolean isDefault;
}
