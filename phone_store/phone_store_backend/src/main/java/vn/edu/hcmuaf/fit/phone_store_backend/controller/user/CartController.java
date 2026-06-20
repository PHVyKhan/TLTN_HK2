package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.CartItemDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.CartService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;
    private Long getUserId(User user) {
        if (user == null) {
            throw new RuntimeException("Chưa đăng nhập");
        }
        return user.getId();
    }

    @GetMapping
    public ResponseEntity<?> get(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body("Chưa đăng nhập");
        }
        return ResponseEntity.ok(cartService.getCart(user.getId()));
    }

    @PostMapping("/add")
    public ResponseEntity<?> add(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                 @RequestBody CartItemDTO item) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        cartService.addToCart(getUserId(user), item);
        return ResponseEntity.ok("OK");
    }

    @PutMapping("/update")
    public ResponseEntity<?> update(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                    @RequestParam Long variantId,
                                    @RequestParam int quantity) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        cartService.updateQuantity(user.getId(), variantId, quantity);
        return ResponseEntity.ok("OK");
    }

    @DeleteMapping("/remove/{variantId}")
    public ResponseEntity<?> remove(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                    @PathVariable Long variantId) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        cartService.removeItem(user.getId(), variantId);
        return ResponseEntity.ok("OK");
    }

    @PostMapping("/merge")
    public ResponseEntity<?> merge(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                   @RequestBody List<CartItemDTO> items) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        cartService.mergeCart(user.getId(), items);
        return ResponseEntity.ok("Merged");
    }

    @GetMapping("/sync")
    public ResponseEntity<?> sync(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        return ResponseEntity.ok(cartService.syncCart(user.getId()));
    }

    @PostMapping("/clear-after-checkout")
    public ResponseEntity<?> clearAfterCheckout(
            @RequestBody Map<String, String> payload,
            @AuthenticationPrincipal UserDetailsImpl userDetails
    ) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = getUserId(user);

        String orderCode = payload.get("orderCode");
        if (orderCode == null || orderCode.isEmpty()) {
            return ResponseEntity.badRequest().body("Thiếu orderCode");
        }

        cartService.clearCartAfterCheckout(userId, orderCode);

        return ResponseEntity.ok("Cleared cart");
    }
}