package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminProductVariantDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ProductRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ProductVariantRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.AdminProductService;

@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'WAREHOUSE_MANAGER')")
public class AdminProductController {
    private final AdminProductService productService;

    @GetMapping
    public ResponseEntity<Page<AdminProductDTO>> getProducts(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(productService.getAllProducts(categoryId, brandId, keyword, pageable));
    }

    @GetMapping("/deleted")
    public ResponseEntity<Page<AdminProductDTO>> getDeletedProducts(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(productService.getDeletedProducts(categoryId, brandId, keyword, pageable));
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<?> restoreProduct(@PathVariable Long id,
                                            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        try {
            productService.restoreProduct(id, userDetails.getUser());
            return ResponseEntity.ok("Khôi phục sản phẩm thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminProductDTO> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PostMapping
    public ResponseEntity<AdminProductDTO> createProduct(@RequestBody ProductRequest request,
                                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(productService.createProduct(request, userDetails.getUser()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AdminProductDTO> updateProduct(@PathVariable Long id,
                                                         @RequestBody ProductRequest request,
                                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(productService.updateProduct(id, request, userDetails.getUser()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id,
                                            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.deleteProduct(id, userDetails.getUser());
        return ResponseEntity.ok("Xóa sản phẩm thành công");
    }

    @DeleteMapping("/{id}/hard")
    public ResponseEntity<?> hardDeleteProduct(@PathVariable Long id,
                                               @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.hardDeleteProduct(id, userDetails.getUser());
        return ResponseEntity.ok("Đã xóa vĩnh viễn sản phẩm");
    }

    @PostMapping("/{productId}/variants")
    public ResponseEntity<AdminProductVariantDTO> addVariant(@PathVariable Long productId,
                                                             @RequestBody ProductVariantRequest request,
                                                             @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(productService.addVariant(productId, request, userDetails.getUser()));
    }

    @PutMapping("/variants/{variantId}")
    public ResponseEntity<?> updateVariant(@PathVariable Long variantId,
                                           @RequestBody ProductVariantRequest request,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.updateVariant(variantId, request, userDetails.getUser());
        return ResponseEntity.ok("Cập nhật biến thể thành công");
    }

    @DeleteMapping("/variants/{variantId}")
    public ResponseEntity<?> deleteVariant(@PathVariable Long variantId,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.deleteVariant(variantId, userDetails.getUser());
        return ResponseEntity.ok("Xóa biến thể thành công");
    }

    @DeleteMapping("/variants/{variantId}/hard")
    public ResponseEntity<?> hardDeleteVariant(@PathVariable Long variantId,
                                               @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.hardDeleteVariant(variantId, userDetails.getUser());
        return ResponseEntity.ok("Đã xóa vĩnh viễn biến thể");
    }

    @PutMapping("/variants/{variantId}/restore")
    public ResponseEntity<?> restoreVariant(@PathVariable Long variantId,
                                            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.restoreVariant(variantId, userDetails.getUser());
        return ResponseEntity.ok("Khôi phục biến thể thành công");
    }

    @GetMapping("/variants/deleted")
    public ResponseEntity<Page<AdminProductVariantDTO>> getDeletedVariants(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());
        return ResponseEntity.ok(productService.getDeletedVariants(pageable));
    }

    @PostMapping("/variants/{variantId}/import")
    public ResponseEntity<?> importStock(@PathVariable Long variantId,
                                         @RequestParam int quantity,
                                         @RequestParam(required = false) String note,
                                         @AuthenticationPrincipal UserDetailsImpl userDetails) {
        productService.importStock(variantId, quantity, note, userDetails.getUser());
        return ResponseEntity.ok("Nhập kho thành công");
    }
}

