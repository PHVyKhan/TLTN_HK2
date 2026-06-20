package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.AddressRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.AddressDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.DeliveryAddressService;

import java.util.List;

@RestController
@RequestMapping("/api/addresses")
@RequiredArgsConstructor
public class DeliveryAddressController {

    private final DeliveryAddressService addressService;

    @GetMapping
    public ResponseEntity<List<AddressDTO>> getMyAddresses(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(addressService.getUserAddresses(user.getId()));
    }

    @PostMapping
    public ResponseEntity<?> addAddress(@AuthenticationPrincipal UserDetailsImpl userDetails, @RequestBody AddressRequest req) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) return ResponseEntity.status(401).build();
        try {
            return ResponseEntity.ok(addressService.addAddress(user.getId(), req));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateAddress(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                           @PathVariable Long id,
                                           @RequestBody AddressRequest req) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) return ResponseEntity.status(401).build();
        try {
            addressService.updateAddress(user.getId(), id, req);
            return ResponseEntity.ok("Cập nhật địa chỉ thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/default")
    public ResponseEntity<?> setDefaultAddress(@AuthenticationPrincipal UserDetailsImpl userDetails, @PathVariable Long id) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) return ResponseEntity.status(401).build();
        try {
            addressService.setDefaultAddress(user.getId(), id);
            return ResponseEntity.ok("Đã đặt làm mặc định");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAddress(@AuthenticationPrincipal UserDetailsImpl userDetails, @PathVariable Long id) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) return ResponseEntity.status(401).build();
        try {
            addressService.deleteAddress(user.getId(), id);
            return ResponseEntity.ok("Xóa thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}