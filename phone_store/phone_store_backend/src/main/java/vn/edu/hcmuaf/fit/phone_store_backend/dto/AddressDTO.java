package vn.edu.hcmuaf.fit.phone_store_backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.DeliveryAddress;

@Data
public class AddressDTO {
    private Long id;
    private String receiverName;
    private String receiverPhone;
    private String provinceId;
    private String districtId;
    private String wardCode;
    private String provinceName;
    private String districtName;
    private String wardName;
    private String addressDetail;

    @JsonProperty("isDefault")
    private boolean isDefault;

    public static AddressDTO fromEntity(DeliveryAddress address) {
        AddressDTO dto = new AddressDTO();
        dto.setId(address.getId());
        dto.setReceiverName(address.getReceiverName());
        dto.setReceiverPhone(address.getReceiverPhone());
        dto.setProvinceId(address.getProvinceId());
        dto.setDistrictId(address.getDistrictId());
        dto.setWardCode(address.getWardCode());
        dto.setProvinceName(address.getProvinceName());
        dto.setDistrictName(address.getDistrictName());
        dto.setWardName(address.getWardName());
        dto.setAddressDetail(address.getAddressDetail());
        dto.setDefault(address.isDefault());
        return dto;
    }
}
