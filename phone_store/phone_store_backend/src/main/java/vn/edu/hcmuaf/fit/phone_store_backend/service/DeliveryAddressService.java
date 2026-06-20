package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.AddressRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.AddressDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.DeliveryAddress;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.DeliveryAddressRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DeliveryAddressService {

    private final DeliveryAddressRepository addressRepo;
    private final UserRepository userRepo;

    public List<AddressDTO> getUserAddresses(Long userId) {
        return addressRepo.findByUserIdOrderByIsDefaultDesc(userId)
                .stream().map(AddressDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public AddressDTO addAddress(Long userId, AddressRequest request) {
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("Tài khoản không tồn tại"));

        DeliveryAddress address = new DeliveryAddress();
        address.setUser(user);
        address.setReceiverName(request.getReceiverName());
        address.setReceiverPhone(request.getReceiverPhone());
        address.setProvinceId(request.getProvinceId());
        address.setDistrictId(request.getDistrictId());
        address.setWardCode(request.getWardCode());
        address.setProvinceName(request.getProvinceName());
        address.setDistrictName(request.getDistrictName());
        address.setWardName(request.getWardName());
        address.setAddressDetail(request.getAddressDetail());

        boolean isFirst = !addressRepo.existsByUserId(userId);
        if (isFirst || request.isDefault()) {
            if (request.isDefault() && !isFirst) {

                clearDefault(userId);
            }
            address.setDefault(true);
        }

        DeliveryAddress saved = addressRepo.save(address);
        return AddressDTO.fromEntity(saved);
    }

    @Transactional
    public void updateAddress(Long userId, Long addressId, AddressRequest request) {
        DeliveryAddress address = addressRepo.findById(addressId)
                .orElseThrow(() -> new RuntimeException("Địa chỉ không tồn tại"));
        if (!address.getUser().getId().equals(userId)) {
            throw new RuntimeException("Không có quyền sửa địa chỉ này");
        }

        address.setReceiverName(request.getReceiverName());
        address.setReceiverPhone(request.getReceiverPhone());
        address.setProvinceId(request.getProvinceId());
        address.setDistrictId(request.getDistrictId());
        address.setWardCode(request.getWardCode());
        address.setProvinceName(request.getProvinceName());
        address.setDistrictName(request.getDistrictName());
        address.setWardName(request.getWardName());
        address.setAddressDetail(request.getAddressDetail());

        addressRepo.save(address);
    }

    @Transactional
    public void setDefaultAddress(Long userId, Long addressId) {
        DeliveryAddress newDefault = addressRepo.findById(addressId)
                .orElseThrow(() -> new RuntimeException("Địa chỉ không tồn tại"));

        if (!newDefault.getUser().getId().equals(userId)) {
            throw new RuntimeException("Không có quyền sửa địa chỉ này");
        }

        clearDefault(userId);
        newDefault.setDefault(true);
        addressRepo.save(newDefault);
    }

    @Transactional
    public void deleteAddress(Long userId, Long addressId) {
        DeliveryAddress address = addressRepo.findById(addressId)
                .orElseThrow(() -> new RuntimeException("Địa chỉ không tồn tại"));

        if (!address.getUser().getId().equals(userId)) {
            throw new RuntimeException("Không có quyền xóa");
        }

        addressRepo.delete(address);

        if (address.isDefault()) {
            List<DeliveryAddress> remaining = addressRepo.findByUserIdOrderByIsDefaultDesc(userId);
            if (!remaining.isEmpty()) {
                remaining.get(0).setDefault(true);
                addressRepo.save(remaining.get(0));
            }
        }
    }

    private void clearDefault(Long userId) {
        List<DeliveryAddress> existing = addressRepo.findByUserIdOrderByIsDefaultDesc(userId);
        for (DeliveryAddress addr : existing) {
            if (addr.isDefault()) {
                addr.setDefault(false);
                addressRepo.save(addr);
            }
        }
    }
}