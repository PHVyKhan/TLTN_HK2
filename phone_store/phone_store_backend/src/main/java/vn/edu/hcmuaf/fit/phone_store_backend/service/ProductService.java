package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ZSetOperations;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ProductDetailDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ProductVariantDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Product;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ProductVariant;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Voucher;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.PromotionalSetting;
import vn.edu.hcmuaf.fit.phone_store_backend.exception.NotFoundException;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductVariantRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.PromotionalSettingRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductGalleryImageRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ProductGalleryImage;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final org.springframework.kafka.core.KafkaTemplate<String, String> kafkaTemplate;
    private final RedisTemplate<String, String> redisTemplate;
    private final VoucherService voucherService;
    private final PromotionalSettingRepository promotionalSettingRepository;
    private final ProductGalleryImageRepository galleryImageRepository;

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

    private Double getActivePromotionalDiscount(Product p) {
        if (p == null) return 0.0;
        List<PromotionalSetting> activePromotions = promotionalSettingRepository.findActivePromotions();

        PromotionalSetting bestPromo = activePromotions.stream()
                .filter(promo -> {
                    if ("ALL".equals(promo.getTargetType())) {
                        return true;
                    } else if ("BRAND".equals(promo.getTargetType()) && p.getBrand() != null && p.getBrand().getId().equals(promo.getTargetId())) {
                        return true;
                    } else if ("CATEGORY".equals(promo.getTargetType()) && p.getCategory() != null && p.getCategory().getId().equals(promo.getTargetId())) {
                        return true;
                    } else if ("PRODUCT".equals(promo.getTargetType()) && p.getId().equals(promo.getTargetId())) {
                        return true;
                    }
                    return false;
                })
                .sorted((a, b) -> {
                    int pComp = Integer.compare(b.getPriority() != null ? b.getPriority() : 0,
                                                a.getPriority() != null ? a.getPriority() : 0);
                    if (pComp != 0) return pComp;

                    int tierA = getTargetTypeTier(a.getTargetType());
                    int tierB = getTargetTypeTier(b.getTargetType());
                    int tComp = Integer.compare(tierB, tierA);
                    if (tComp != 0) return tComp;

                    return Double.compare(b.getDiscountPercent(), a.getDiscountPercent());
                })
                .findFirst()
                .orElse(null);

        return bestPromo != null ? bestPromo.getDiscountPercent() : 0.0;
    }

    private int getTargetTypeTier(String targetType) {
        if ("PRODUCT".equals(targetType)) return 4;
        if ("BRAND".equals(targetType)) return 3;
        if ("CATEGORY".equals(targetType)) return 2;
        return 1;
    }

    @Transactional(readOnly = true)
    public Page<ProductDTO> filterProducts(Long userId,
                                           Long categoryId, Long brandId,
                                           Double minPrice, Double maxPrice,
                                           Integer ram, Integer rom,
                                           String chip,
                                           Integer pinMin, Integer pinMax,
                                           String keyword,
                                           Pageable pageable) {

        Specification<Product> spec = (root, query, cb) -> {

            query.distinct(true);
            var predicate = cb.conjunction();

            predicate = cb.and(predicate, cb.isTrue(root.get("active")));
            predicate = cb.and(predicate, cb.isNull(root.get("deletedAt")));

            Join<Product, ProductVariant> join = root.join("variants", JoinType.LEFT);

            if (categoryId != null) {
                predicate = cb.and(predicate,
                        cb.equal(root.get("category").get("id"), categoryId));
            }

            if (brandId != null) {
                predicate = cb.and(predicate,
                        cb.equal(root.get("brand").get("id"), brandId));
            }

            if (minPrice != null) {
                predicate = cb.and(predicate,
                        cb.or(
                                cb.isNull(join.get("price")),
                                cb.greaterThanOrEqualTo(join.get("price"), minPrice)
                        ));
            }

            if (maxPrice != null) {
                predicate = cb.and(predicate,
                        cb.or(
                                cb.isNull(join.get("price")),
                                cb.lessThanOrEqualTo(join.get("price"), maxPrice)
                        ));
            }

            if (ram != null) {
                predicate = cb.and(predicate,
                        cb.or(
                                cb.isNull(join.get("ram")),
                                cb.equal(join.get("ram"), ram)
                        ));
            }

            if (rom != null) {
                predicate = cb.and(predicate,
                        cb.or(
                                cb.isNull(join.get("rom")),
                                cb.equal(join.get("rom"), rom)
                        ));
            }

            if (chip != null && !chip.isEmpty()) {
                predicate = cb.and(predicate,
                        cb.like(root.get("processor"), "%" + chip + "%"));
            }

            if (pinMin != null) {
                predicate = cb.and(predicate,
                        cb.greaterThanOrEqualTo(root.get("battery"), pinMin));
            }

            if (pinMax != null) {
                predicate = cb.and(predicate,
                        cb.lessThanOrEqualTo(root.get("battery"), pinMax));
            }

            if (keyword != null && !keyword.trim().isEmpty()) {
                String cleaned = keyword.toLowerCase().replaceAll("\\s+", "");
                predicate = cb.and(predicate,
                        cb.like(
                                cb.lower(
                                        cb.function("REPLACE", String.class,
                                                root.get("name"),
                                                cb.literal(" "),
                                                cb.literal("")
                                        )
                                ),
                                "%" + cleaned + "%"
                        ));
            }

            return predicate;
        };

        return productRepository.findAll(spec, pageable)
                .map(p -> convertToDTO(p, userId));
    }

    @Transactional(readOnly = true)
    public ProductDetailDTO getProductDetail(Long userId, Long id) {

        Product product = productRepository.findById(id)
                .filter(p -> Boolean.TRUE.equals(p.getActive()) && p.getDeletedAt() == null)
                .orElseThrow(() -> new NotFoundException("Sản phẩm không tồn tại hoặc đã bị ẩn"));

        List<ProductVariant> variants = variantRepository.findByProductId(id)
                .stream()
                .sorted((a, b) -> a.getRom().compareTo(b.getRom()))
                .collect(Collectors.toList());

        ProductDetailDTO dto = new ProductDetailDTO();

        dto.setId(product.getId());
        dto.setName(product.getName());
        dto.setDescription(product.getDescription());

        dto.setImage(normalizeImagePath(product.getImage()));
        dto.setRating(product.getRating());
        dto.setScreen(product.getScreen());
        dto.setProcessor(product.getProcessor());
        dto.setCamera(product.getCamera());
        dto.setBattery(product.getBattery());

        dto.setBrandName(product.getBrand() != null ? product.getBrand().getName() : null);
        dto.setCategoryName(product.getCategory() != null ? product.getCategory().getName() : null);

        List<ProductVariantDTO> variantDTOs = variants.stream()
                .map(this::convertToVariantDTO)
                .collect(Collectors.toList());
        dto.setVariants(variantDTOs);

        List<String> galleryFromDb = galleryImageRepository
                .findByProductIdOrderBySortOrderAsc(product.getId())
                .stream()
                .map(ProductGalleryImage::getImageUrl)
                .map(this::normalizeImagePath)
                .collect(Collectors.toList());

        Set<String> imageSet = new LinkedHashSet<>();

        if (product.getImage() != null) {
            imageSet.add(normalizeImagePath(product.getImage()));
        }

        imageSet.addAll(galleryFromDb);

        if (variants.size() == 1) {

            ProductVariant single = variants.get(0);
            if (single.getImage() != null) {
                imageSet.add(normalizeImagePath(single.getImage()));
            }
        } else {

            variants.stream()
                    .map(ProductVariant::getImage)
                    .filter(Objects::nonNull)
                    .map(this::normalizeImagePath)
                    .forEach(imageSet::add);
        }
        dto.setGalleryImages(new ArrayList<>(imageSet));

        if (variants == null || variants.isEmpty()) {
            dto.setPrice(product.getPrice());
            dto.setDiscountPrice(product.getDiscountPrice());
        } else {
            Optional<ProductVariant> minVariant = variants.stream()
                    .filter(v -> v.getStock() != null && v.getStock() > 0)
                    .min(Comparator.comparing(ProductVariant::getPrice));

            if (minVariant.isPresent()) {
                dto.setPrice(minVariant.get().getOriginalPrice());
                dto.setDiscountPrice(minVariant.get().getPrice());
            } else {
                dto.setPrice(product.getPrice());
                dto.setDiscountPrice(product.getDiscountPrice());
            }
        }

        if (userId != null && dto.getPrice() != null) {
            Optional<Voucher> bestPrivate = voucherService.findBestPrivateVoucherForProduct(userId, id);
            if (bestPrivate.isPresent()) {
                Voucher v = bestPrivate.get();
                double personalPrice = dto.getPrice() * (1 - v.getDiscount() / 100.0);
                dto.setPersonalDiscountPrice(personalPrice);
                dto.setPersonalDiscountPercent(v.getDiscount().intValue());
            }
        }

        if (dto.getPrice() != null) {
            Double commonDiscountPercent = getActivePromotionalDiscount(product);
            Double commonDiscountedPrice = dto.getPrice() * (1 - commonDiscountPercent / 100.0);
            dto.setCommonDiscountPrice(commonDiscountedPrice);
            dto.setCommonDiscountPercent(commonDiscountPercent.intValue());
        }

        return dto;
    }

    public void trackProductView(Long userId, Long productId) {
        if (userId != null && productId != null) {
            String message = userId + ":" + productId;
            kafkaTemplate.send("user-product-views", message);
        }
    }

    private ProductVariantDTO convertToVariantDTO(ProductVariant v) {
        ProductVariantDTO dto = new ProductVariantDTO();
        dto.setId(v.getId());
        dto.setRam(v.getRam());
        dto.setRom(v.getRom());
        dto.setColor(v.getColor());
        dto.setPrice(v.getPrice());
        dto.setOriginalPrice(v.getOriginalPrice());
        dto.setStock(v.getStock());
        dto.setImage(normalizeImagePath(v.getImage()));
        return dto;
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getFeaturedProducts(Long userId) {
        return productRepository.findAll(PageRequest.of(0, 50, Sort.by("rating").descending()))
                .stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()) && p.getDeletedAt() == null)
                .limit(8)
                .map(p -> convertToDTO(p, userId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getBestSellingProducts(Long userId) {
        return productRepository.findAll(PageRequest.of(0, 100, Sort.by("sold").descending()))
                .stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()) && p.getDeletedAt() == null)
                .filter(p -> p.getSold() != null && p.getSold() > 0)
                .limit(10)
                .map(p -> convertToDTO(p, userId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getSimilarProducts(Long userId, Long productId) {
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null) return List.of();
        return productRepository.findByBrandId(product.getBrand().getId(), PageRequest.of(0, 20))
                .stream()
                .filter(p -> !p.getId().equals(productId))
                .filter(p -> Boolean.TRUE.equals(p.getActive()) && p.getDeletedAt() == null)
                .limit(4)
                .map(p -> convertToDTO(p, userId))
                .collect(Collectors.toList());
    }

    private ProductDTO convertToDTO(Product p, Long userId) {
        Integer totalStock = 0;
        if (p.getVariants() != null) {
            totalStock = p.getVariants().stream()
                    .map(ProductVariant::getStock)
                    .filter(Objects::nonNull)
                    .reduce(0, Integer::sum);
        }

        List<ProductVariant> variants = p.getVariants();
        if (variants == null || variants.isEmpty()) {
            return buildDTO(p, p.getPrice(), p.getDiscountPrice(), totalStock, userId);
        }

        List<ProductVariant> availableVariants = variants.stream()
                .filter(v -> v.getStock() != null && v.getStock() > 0)
                .toList();

        if (availableVariants.isEmpty()) {
            return buildDTO(p, p.getPrice(), p.getDiscountPrice(), totalStock, userId);
        }

        Double minPrice = availableVariants.stream()
                .map(ProductVariant::getPrice)
                .filter(Objects::nonNull)
                .min(Double::compareTo)
                .orElse(p.getPrice());

        Double originalMinPrice = availableVariants.stream()
                .map(v -> v.getOriginalPrice() != null ? v.getOriginalPrice() : v.getPrice())
                .min(Double::compareTo)
                .orElse(p.getPrice());

        Integer percent = null;
        if (originalMinPrice != null && minPrice != null && originalMinPrice > minPrice) {
            percent = (int) Math.round((1 - minPrice / originalMinPrice) * 100);
        }

        return buildDTO(p, originalMinPrice, minPrice, percent, totalStock, userId);
    }

    private ProductDTO buildDTO(Product p, Double originalPrice, Double discountPrice,
                                Integer totalStock, Long userId) {
        return buildDTO(p, originalPrice, discountPrice, null, totalStock, userId);
    }

    private ProductDTO buildDTO(Product p, Double originalPrice, Double discountPrice,
                                Integer percent, Integer totalStock, Long userId) {
        ProductDTO dto = new ProductDTO();
        Double safeOriginal = originalPrice != null ? originalPrice : 0;
        Double safeDiscount = discountPrice != null ? discountPrice : safeOriginal;

        Double commonDiscountPercent = getActivePromotionalDiscount(p);
        Double commonDiscountedPrice = safeOriginal * (1 - commonDiscountPercent / 100.0);

        dto.setId(p.getId());
        dto.setName(p.getName());
        dto.setPrice(safeOriginal);
        dto.setDiscountPrice(safeDiscount);
        dto.setDiscountPercent(percent);
        dto.setImage(normalizeImagePath(p.getImage()));
        dto.setRating(p.getRating());
        dto.setSold(p.getSold());
        dto.setBrandName(p.getBrand() != null ? p.getBrand().getName() : null);
        dto.setCategoryName(p.getCategory() != null ? p.getCategory().getName() : null);
        dto.setTotalStock(totalStock);

        dto.setCommonDiscountPrice(commonDiscountedPrice);
        dto.setCommonDiscountPercent(commonDiscountPercent.intValue());

        if (userId != null) {
            Optional<Voucher> bestPrivate = voucherService.findBestPrivateVoucherForProduct(userId, p.getId());
            if (bestPrivate.isPresent()) {
                Voucher v = bestPrivate.get();
                double personalPrice = safeOriginal * (1 - v.getDiscount() / 100.0);
                dto.setPersonalDiscountPrice(personalPrice);
                dto.setPersonalDiscountPercent(v.getDiscount().intValue());
            }
        }
        return dto;
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getNewArrivals(Long userId) {
        return productRepository.findAll(PageRequest.of(0, 50, Sort.by("id").descending()))
                .stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()) && p.getDeletedAt() == null)
                .limit(8)
                .map(p -> convertToDTO(p, userId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> searchProducts(Long userId, String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) return List.of();
        String cleaned = keyword.toLowerCase().replaceAll("\\s+", "");
        return productRepository.searchIgnoreSpace(cleaned, PageRequest.of(0, 10))
                .stream()
                .map(p -> convertToDTO(p, userId))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductDetailDTO> getProductsForCompare(List<Long> ids) {
        return ids.stream()
                .map(id -> getProductDetail(null, id))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getTopSellingProductsByPeriod(Long userId, LocalDateTime from, LocalDateTime to, int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        List<Object[]> results = productRepository.findTopSellingProductsBetween(from, to, pageable);
        return results.stream()
                .map(row -> convertToDTO((Product) row[0], userId))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProductDTO> getTopViewedProductsToday(Long userId, int limit) {
        String today = LocalDate.now().toString();
        String key = "product:daily:views:" + today;
        Set<ZSetOperations.TypedTuple<String>> topSet =
                redisTemplate.opsForZSet().reverseRangeWithScores(key, 0, limit - 1);

        if (topSet == null || topSet.isEmpty()) return Collections.emptyList();

        List<Long> productIds = topSet.stream()
                .map(tuple -> Long.parseLong(tuple.getValue()))
                .collect(Collectors.toList());

        List<Product> products = productRepository.findAllById(productIds);
        Map<Long, Double> scoreMap = topSet.stream()
                .collect(Collectors.toMap(
                        tuple -> Long.parseLong(tuple.getValue()),
                        ZSetOperations.TypedTuple::getScore
                ));

        return products.stream()
                .sorted(Comparator.comparingDouble(p -> -scoreMap.getOrDefault(p.getId(), 0.0)))
                .map(p -> convertToDTO(p, userId))
                .collect(Collectors.toList());
    }

    public long getTotalViewsToday() {
        String today = LocalDate.now().toString();
        String key = "product:daily:views:" + today;
        Set<ZSetOperations.TypedTuple<String>> all =
                redisTemplate.opsForZSet().rangeWithScores(key, 0, -1);
        if (all == null) return 0L;
        return all.stream()
                .mapToLong(tuple -> tuple.getScore().longValue())
                .sum();
    }
}