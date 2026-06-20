package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ApplyVoucherRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.UserVoucher;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Voucher;
import vn.edu.hcmuaf.fit.phone_store_backend.service.VoucherService;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/vouchers")
@RequiredArgsConstructor
public class VoucherController {

    private final VoucherService service;

    @GetMapping
    public List<Voucher> getAll() {
        return service.getAll();
    }

    @PostMapping("/save/{id}")
    public ResponseEntity<?> saveVoucher(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {

        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }

        try {
            service.saveVoucher(user.getId(), id);
            return ResponseEntity.ok("Đã lưu voucher!");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/my")
    public ResponseEntity<?> my(@AuthenticationPrincipal UserDetailsImpl userDetails) {

        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }

        return ResponseEntity.ok(service.getMyVoucher(user.getId()));
    }

    @PostMapping("/apply")
    public ResponseEntity<?> applyVoucher(
            @RequestBody ApplyVoucherRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        try {
            double discount = service.applyVoucher(
                    user.getId(),
                    request.getVoucherId(),
                    request.getCode(),
                    request.getTotal(),
                    request.getItems()
            );

            Voucher v = null;
            if (request.getCode() != null) {

                v = service.getVoucherByCode(request.getCode());
            } else {
                v = service.getVoucherById(request.getVoucherId());
            }

            Map<String, Object> result = new HashMap<>();
            result.put("discount", discount);

            result.put("isFreeShip", "FREE_SHIP".equals(v.getVoucherType()));
            result.put("voucherId", v.getId());
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/saved")
    public ResponseEntity<?> getSavedVouchers(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        List<UserVoucher> savedVouchers = service.getMySavedVouchers(user.getId());
        return ResponseEntity.ok(savedVouchers);
    }
}