package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ProductDetailDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.ProductService;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<Page<ProductDTO>> filterProducts(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) Integer ram,
            @RequestParam(required = false) Integer rom,
            @RequestParam(required = false) String chip,
            @RequestParam(required = false) Integer pinMin,
            @RequestParam(required = false) Integer pinMax,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {

        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = (user != null) ? user.getId() : null;
        Pageable pageable = PageRequest.of(page, size);
        Page<ProductDTO> result = productService.filterProducts(
                userId, categoryId, brandId, minPrice, maxPrice,
                ram, rom, chip, pinMin, pinMax, keyword, pageable);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductDetailDTO> getProductDetail(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long id) {

        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user != null) {
            productService.trackProductView(user.getId(), id);
        }
        Long userId = (user != null) ? user.getId() : null;
        return ResponseEntity.ok(productService.getProductDetail(userId, id));
    }

    @GetMapping("/featured")
    public ResponseEntity<List<ProductDTO>> getFeaturedProducts(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = (user != null) ? user.getId() : null;
        return ResponseEntity.ok(productService.getFeaturedProducts(userId));
    }

    @GetMapping("/best-selling")
    public ResponseEntity<?> getBestSellingProducts(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestParam(required = false, defaultValue = "ALL") String period) {

        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = (user != null) ? user.getId() : null;
        LocalDateTime now = LocalDateTime.now();

        if ("TODAY_VIEWS".equalsIgnoreCase(period)) {
            List<ProductDTO> products = productService.getTopViewedProductsToday(userId, 10);
            long totalViews = productService.getTotalViewsToday();
            return ResponseEntity.ok(Map.of(
                    "products", products,
                    "totalViews", totalViews
            ));
        }

        List<ProductDTO> result;
        switch (period.toUpperCase()) {
            case "WEEK":
                LocalDateTime weekStart = now.minusWeeks(1);
                result = productService.getTopSellingProductsByPeriod(userId, weekStart, now, 10);
                break;
            case "MONTH":
                LocalDateTime monthStart = now.minusMonths(1);
                result = productService.getTopSellingProductsByPeriod(userId, monthStart, now, 10);
                break;
            default:
                result = productService.getBestSellingProducts(userId);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}/similar")
    public ResponseEntity<List<ProductDTO>> getSimilarProducts(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @PathVariable Long id) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = (user != null) ? user.getId() : null;
        return ResponseEntity.ok(productService.getSimilarProducts(userId, id));
    }

    @GetMapping("/new-arrivals")
    public ResponseEntity<List<ProductDTO>> getNewArrivals(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = (user != null) ? user.getId() : null;
        return ResponseEntity.ok(productService.getNewArrivals(userId));
    }

    @GetMapping("/search")
    public ResponseEntity<List<ProductDTO>> searchProducts(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestParam String keyword) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        Long userId = (user != null) ? user.getId() : null;
        return ResponseEntity.ok(productService.searchProducts(userId, keyword));
    }

    @GetMapping("/compare")
    public ResponseEntity<List<ProductDetailDTO>> compareProducts(
            @RequestParam List<Long> ids) {

        return ResponseEntity.ok(productService.getProductsForCompare(ids));
    }
}