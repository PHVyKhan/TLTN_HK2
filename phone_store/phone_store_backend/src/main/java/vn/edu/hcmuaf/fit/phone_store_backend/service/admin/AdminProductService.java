package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminProductVariantDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ProductRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ProductVariantRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.*;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminProductService {
    private final ProductRepository productRepo;
    private final ProductVariantRepository variantRepo;
    private final BrandRepository brandRepo;
    private final CategoryRepository categoryRepo;
    private final InventoryLogRepository inventoryLogRepo;
    private final ProductGalleryImageRepository galleryRepo;
    private final ActivityLogService activityLogService;
    private final PromotionalSettingRepository promotionalSettingRepo;

    public Page<AdminProductDTO> getAllProducts(Long categoryId, Long brandId, String keyword, Pageable pageable) {
        return productRepo.filterProductsAdmin(categoryId, brandId, keyword, pageable)
                .map(this::convertToAdminDTO);
    }

    public Page<AdminProductDTO> getDeletedProducts(Long categoryId, Long brandId, String keyword, Pageable pageable) {
        return productRepo.filterDeletedProductsAdmin(categoryId, brandId, keyword, pageable)
                .map(this::convertToAdminDTO);
    }

    @Transactional
    public void restoreProduct(Long id, User staff) {
        Product product = productRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));
        if (product.getDeletedAt() != null &&
                product.getDeletedAt().isBefore(LocalDateTime.now().minusDays(7))) {
            throw new RuntimeException("Không thể khôi phục: sản phẩm đã bị xóa quá 7 ngày");
        }
        product.setActive(true);
        product.setDeletedAt(null);
        productRepo.save(product);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    product.getId(), String.valueOf(product.getId()), "Khôi phục sản phẩm", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_RESTORE: " + e.getMessage());
        }
    }

    @Transactional
    public void hardDeleteProduct(Long id, User staff) {
        Product product = productRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));

        galleryRepo.deleteByProductId(id);

        variantRepo.deleteByProductId(id);

        productRepo.delete(product);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_DELETE, ActivityLog.ModuleType.PRODUCT,
                    id, String.valueOf(id), "Xóa vĩnh viễn sản phẩm", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_HARD_DELETE: " + e.getMessage());
        }
    }

    public AdminProductDTO getProductById(Long id) {
        Product product = productRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));
        return convertToAdminDTO(product);
    }

    @Transactional
    public AdminProductDTO createProduct(ProductRequest request, User staff) {
        Product product = new Product();
        mapRequestToProduct(request, product);
        product.setActive(true);
        product.setSold(0);
        product.setRating(0.0);
        Product saved = productRepo.save(product);

        processVariants(saved, request);

        saveGalleryImages(saved.getId(), request.getGalleryImages());

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_CREATE, ActivityLog.ModuleType.PRODUCT,
                    saved.getId(), String.valueOf(saved.getId()), "Tạo sản phẩm mới", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_CREATE: " + e.getMessage());
        }

        return convertToAdminDTO(saved);
    }

    @Transactional
    public AdminProductDTO updateProduct(Long id, ProductRequest request, User staff) {
        Product product = productRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));
        mapRequestToProduct(request, product);

        processVariants(product, request);

        galleryRepo.deleteByProductId(id);
        saveGalleryImages(id, request.getGalleryImages());

        Product saved = productRepo.save(product);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    saved.getId(), String.valueOf(saved.getId()), "Cập nhật sản phẩm", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_UPDATE: " + e.getMessage());
        }

        return convertToAdminDTO(saved);
    }

    @Transactional
    public void deleteProduct(Long id, User staff) {
        Product product = productRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));
        product.setActive(false);
        product.setDeletedAt(LocalDateTime.now());
        productRepo.save(product);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_DELETE, ActivityLog.ModuleType.PRODUCT,
                    product.getId(), String.valueOf(product.getId()), "Xóa/Vô hiệu hóa sản phẩm", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_DELETE: " + e.getMessage());
        }
    }

    @Transactional
    public AdminProductVariantDTO addVariant(Long productId, ProductVariantRequest request, User staff) {
        Product product = productRepo.findById(productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));
        ProductVariant variant = new ProductVariant();
        variant.setProduct(product);
        variant.setRam(request.getRam());
        variant.setRom(request.getRom());
        variant.setColor(request.getColor());
        variant.setPrice(request.getPrice());
        variant.setOriginalPrice(request.getOriginalPrice());
        variant.setStock(request.getStock());
        variant.setImage(request.getImage());
        ProductVariant saved = variantRepo.save(variant);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_VARIANT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    product.getId(), String.valueOf(product.getId()), "Thêm biến thể mới", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_VARIANT_UPDATE: " + e.getMessage());
        }

        return convertToVariantDTO(saved);
    }

    @Transactional
    public void updateVariant(Long variantId, ProductVariantRequest request, User staff) {
        ProductVariant variant = variantRepo.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Biến thể không tồn tại"));
        variant.setRam(request.getRam());
        variant.setRom(request.getRom());
        variant.setColor(request.getColor());
        variant.setPrice(request.getPrice());
        variant.setOriginalPrice(request.getOriginalPrice());
        variant.setStock(request.getStock());
        variant.setImage(request.getImage());
        variantRepo.save(variant);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_VARIANT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    variant.getProduct().getId(), String.valueOf(variant.getProduct().getId()), "Cập nhật biến thể", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_VARIANT_UPDATE: " + e.getMessage());
        }
    }

    @Transactional
    public void deleteVariant(Long variantId, User staff) {

        ProductVariant variant = variantRepo.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Biến thể không tồn tại"));
        variant.setDeletedAt(LocalDateTime.now());
        variantRepo.save(variant);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_VARIANT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    variant.getProduct().getId(), String.valueOf(variant.getProduct().getId()), "Xóa biến thể", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_VARIANT_DELETE: " + e.getMessage());
        }
    }

    @Transactional
    public void restoreVariant(Long variantId, User staff) {
        ProductVariant variant = variantRepo.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Biến thể không tồn tại"));

        if (variant.getDeletedAt() != null &&
            variant.getDeletedAt().isBefore(LocalDateTime.now().minusDays(7))) {
            throw new RuntimeException("Không thể khôi phục: biến thể đã bị xóa quá 7 ngày");
        }

        variant.setDeletedAt(null);
        variantRepo.save(variant);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_VARIANT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    variant.getProduct().getId(), String.valueOf(variant.getProduct().getId()), "Khôi phục biến thể", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_VARIANT_RESTORE: " + e.getMessage());
        }
    }

    @Transactional
    public void hardDeleteVariant(Long variantId, User staff) {
        ProductVariant variant = variantRepo.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Biến thể không tồn tại"));

        Long productId = variant.getProduct().getId();
        variantRepo.delete(variant);

        try {
            activityLogService.recordActivity(staff, ActivityLog.ActionType.PRODUCT_VARIANT_UPDATE, ActivityLog.ModuleType.PRODUCT,
                    productId, String.valueOf(productId), "Xóa vĩnh viễn biến thể", null, null, null, null);
        } catch (Exception e) {
            System.err.println("Failed to log PRODUCT_VARIANT_HARD_DELETE: " + e.getMessage());
        }
    }

    public Page<AdminProductVariantDTO> getDeletedVariants(Pageable pageable) {
        return variantRepo.findDeletedVariants(pageable)
                .map(this::convertToVariantDTO);
    }

    private void processVariants(Product product, ProductRequest request) {

        List<PromotionalSetting> activePromos = promotionalSettingRepo.findActivePromotions();

        if (request.getVariants() != null && !request.getVariants().isEmpty()) {
            for (ProductVariantRequest vReq : request.getVariants()) {
                if (vReq.getId() != null) {
                    ProductVariant existing = variantRepo.findById(vReq.getId()).orElse(null);
                    if (existing != null) {
                        existing.setRam(vReq.getRam());
                        existing.setRom(vReq.getRom());
                        existing.setColor(vReq.getColor());
                        existing.setOriginalPrice(vReq.getOriginalPrice());
                        existing.setPrice(calculateDiscountedPrice(product, existing, activePromos));
                        existing.setStock(vReq.getStock());
                        existing.setImage(vReq.getImage());
                        variantRepo.save(existing);
                    }
                } else {
                    ProductVariant nv = new ProductVariant();
                    nv.setProduct(product);
                    nv.setRam(vReq.getRam());
                    nv.setRom(vReq.getRom());
                    nv.setColor(vReq.getColor());
                    nv.setOriginalPrice(vReq.getOriginalPrice());
                    nv.setPrice(calculateDiscountedPrice(product, nv, activePromos));
                    nv.setStock(vReq.getStock());
                    nv.setImage(vReq.getImage());
                    variantRepo.save(nv);
                }
            }
        } else if (request.getOriginalPrice() != null) {

            List<ProductVariant> currentVariants = variantRepo.findByProductId(product.getId());
            ProductVariant target;
            if (!currentVariants.isEmpty()) {
                target = currentVariants.get(0);
            } else {
                target = new ProductVariant();
                target.setProduct(product);
            }
            target.setOriginalPrice(request.getOriginalPrice());
            target.setPrice(calculateDiscountedPrice(product, target, activePromos));
            target.setRam(request.getRam());
            target.setRom(request.getRom());
            target.setStock(request.getStock());
            target.setColor(request.getColor());
            target.setImage(product.getImage());
            variantRepo.save(target);
        }
    }

    public double calculateDiscountedPrice(Product product, ProductVariant variant, List<PromotionalSetting> activePromos) {
        if (variant.getOriginalPrice() == null) return 0.0;
        PromotionalSetting bestPromo = null;

        for (PromotionalSetting promo : activePromos) {
            boolean isMatch = false;
            if ("ALL".equals(promo.getTargetType())) {
                isMatch = true;
            } else if ("BRAND".equals(promo.getTargetType()) && product.getBrand() != null && product.getBrand().getId().equals(promo.getTargetId())) {
                isMatch = true;
            } else if ("CATEGORY".equals(promo.getTargetType()) && product.getCategory() != null && product.getCategory().getId().equals(promo.getTargetId())) {
                isMatch = true;
            } else if ("PRODUCT".equals(promo.getTargetType()) && (
                    (variant.getId() != null && variant.getId().equals(promo.getTargetId())) ||
                    product.getId().equals(promo.getTargetId())
            )) {
                isMatch = true;
            }

            if (isMatch) {
                if (bestPromo == null) {
                    bestPromo = promo;
                } else {
                    int pComp = Integer.compare(promo.getPriority() != null ? promo.getPriority() : 0,
                                                bestPromo.getPriority() != null ? bestPromo.getPriority() : 0);
                    if (pComp > 0) {
                        bestPromo = promo;
                    } else if (pComp == 0 && promo.getDiscountPercent() > bestPromo.getDiscountPercent()) {
                        bestPromo = promo;
                    }
                }
            }
        }

        if (bestPromo != null && bestPromo.getDiscountPercent() > 0) {
            return variant.getOriginalPrice() * (1 - bestPromo.getDiscountPercent() / 100);
        }
        return variant.getOriginalPrice();
    }

    @Transactional
    public void importStock(Long variantId, int quantity, String note, User staff) {
        ProductVariant variant = variantRepo.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Biến thể không tồn tại"));
        variant.setStock(variant.getStock() + quantity);
        variantRepo.save(variant);

        InventoryLog log = new InventoryLog();
        log.setVariantId(variantId);
        log.setStaff(staff);
        log.setQuantityChange(quantity);
        log.setReason(note);
        inventoryLogRepo.save(log);
    }

    private void saveGalleryImages(Long productId, List<String> urls) {
        if (urls == null || urls.isEmpty()) return;
        for (int i = 0; i < urls.size(); i++) {
            String url = urls.get(i);
            if (url != null && !url.trim().isEmpty()) {
                ProductGalleryImage img = new ProductGalleryImage();
                img.setProductId(productId);
                img.setImageUrl(url.trim());
                img.setSortOrder(i);
                galleryRepo.save(img);
            }
        }
    }

    private String normalizeImagePath(String path) {
        if (path == null) return null;
        path = path.replace("\\", "/");
        if (path.contains("src/assets")) {
            path = path.replace("src/assets", "/images");
        }
        if (!path.startsWith("/images") && !path.startsWith("/uploads") && !path.startsWith("http")) {
            path = "/images/" + path;
        }
        return path;
    }

    private void mapRequestToProduct(ProductRequest req, Product product) {
        product.setName(req.getName());
        product.setDescription(req.getDescription());
        product.setImage(req.getImage());
        product.setScreen(req.getScreen());
        product.setProcessor(req.getProcessor());
        product.setCamera(req.getCamera());
        product.setBattery(req.getBattery());
        if (req.getBrandId() != null) {
            product.setBrand(brandRepo.findById(req.getBrandId()).orElse(null));
        }
        if (req.getCategoryId() != null) {
            product.setCategory(categoryRepo.findById(req.getCategoryId()).orElse(null));
        }
    }

    private AdminProductDTO convertToAdminDTO(Product p) {
        AdminProductDTO dto = new AdminProductDTO();
        dto.setId(p.getId());
        dto.setName(p.getName());
        dto.setDescription(p.getDescription());
        dto.setPrice(p.getPrice());
        dto.setDiscountPrice(p.getDiscountPrice());
        dto.setImage(normalizeImagePath(p.getImage()));
        dto.setRating(p.getRating());
        dto.setSold(p.getSold());
        dto.setTotalStock(p.getTotalStock());
        dto.setScreen(p.getScreen());
        dto.setProcessor(p.getProcessor());
        dto.setCamera(p.getCamera());
        dto.setBattery(p.getBattery());
        dto.setActive(p.getActive());
        dto.setBrandId(p.getBrand() != null ? p.getBrand().getId() : null);
        dto.setCategoryId(p.getCategory() != null ? p.getCategory().getId() : null);
        dto.setBrandName(p.getBrand() != null ? p.getBrand().getName() : null);
        dto.setCategoryName(p.getCategory() != null ? p.getCategory().getName() : null);

        if (p.getVariants() != null) {
            dto.setVariants(p.getVariants().stream()
                    .filter(v -> v.getDeletedAt() == null)
                    .map(this::convertToVariantDTO)
                    .collect(Collectors.toList()));
        } else {
            dto.setVariants(new java.util.ArrayList<>());
        }

        List<String> galleryUrls = galleryRepo.findByProductIdOrderBySortOrderAsc(p.getId())
                .stream()
                .map(ProductGalleryImage::getImageUrl)
                .map(this::normalizeImagePath)
                .collect(Collectors.toList());
        dto.setGalleryImages(galleryUrls);
        dto.setDeletedAt(p.getDeletedAt());
        return dto;
    }

    private AdminProductVariantDTO convertToVariantDTO(ProductVariant v) {
        AdminProductVariantDTO dto = new AdminProductVariantDTO();
        dto.setId(v.getId());
        dto.setRam(v.getRam());
        dto.setRom(v.getRom());
        dto.setColor(v.getColor());
        dto.setPrice(v.getPrice());
        dto.setOriginalPrice(v.getOriginalPrice());
        dto.setStock(v.getStock());
        dto.setImage(normalizeImagePath(v.getImage()));
        dto.setDeletedAt(v.getDeletedAt());
        dto.setProductName(v.getProduct() != null ? v.getProduct().getName() : null);
        return dto;
    }
}
