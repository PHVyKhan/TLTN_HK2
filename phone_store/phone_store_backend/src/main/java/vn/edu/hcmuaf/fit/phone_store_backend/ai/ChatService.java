package vn.edu.hcmuaf.fit.phone_store_backend.ai;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Product;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final SimpleVectorStore vectorStore;
    private final GeminiClient geminiClient;
    private final ProductRepository productRepository;

    private static final int MAX_HISTORY = 6;

    private static final String SYSTEM_INSTRUCTION =
        "Bạn là trợ lý AI ảo của cửa hàng điện thoại Phone Store. " +
        "Bạn phải luôn tư vấn thân thiện, nhiệt tình bằng tiếng Việt. " +
        "Nhiệm vụ của bạn là tư vấn sản phẩm dựa trên các THÔNG TIN SẢN PHẨM (Context) được cung cấp dưới đây. " +
        "TUYỆT ĐỐI KHÔNG bịa đặt thông tin sản phẩm, giá cả, hoặc thông số nếu không có trong Context. " +
        "LƯU Ý QUAN TRỌNG: Hãy trả lời đúng trọng tâm câu hỏi. Nếu khách hỏi chung về 'điện thoại' mà không nhắc đến thương hiệu (như iPhone, Samsung...), thì tuyệt đối KHÔNG ĐƯỢC tự ý thu hẹp câu trả lời vào một thương hiệu. " +
        "Nếu không có sản phẩm nào phù hợp mức giá/yêu cầu, hãy trả lời chung: 'Hiện tại cửa hàng không có mẫu điện thoại nào phù hợp với yêu cầu của bạn'. " +
        "Khi gợi ý sản phẩm, BẮT BUỘC phải cung cấp hình ảnh và link mua hàng theo định dạng: [IMG:URL] và [MUA:ID] ngay sau tên sản phẩm. " +
        "Chỉ đưa ra 2-3 lựa chọn phù hợp nhất để tránh làm khách rối. Trình bày bằng Markdown.";

    private static final String STORE_KNOWLEDGE =
        "--- THÔNG TIN CHUNG VỀ CỬA HÀNG ---\n" +
        "- Tên cửa hàng: Phone Store.\n" +
        "- Trả góp: Có hỗ trợ trả góp 0% qua thẻ tín dụng và các công ty tài chính. Thủ tục duyệt nhanh chỉ cần CCCD.\n" +
        "- Giao hàng: Miễn phí giao hàng toàn quốc. Nội thành nhận trong ngày, tỉnh khác từ 2-3 ngày.\n" +
        "- Bảo hành: 1 đổi 1 trong 30 ngày nếu có lỗi từ nhà sản xuất. Máy mới bảo hành chính hãng 12 tháng.\n" +
        "- Thanh toán: Hỗ trợ tiền mặt, quẹt thẻ, VNPay, Momo và chuyển khoản.\n" +
        "------------------------------------\n\n";

    private String cachedProductContext = null;
    private long lastCacheTime = 0;
    private static final long CACHE_DURATION_MS = 5 * 60 * 1000;

    public String chatWithBot(String userMessage, List<Map<String, String>> history) {
        String combinedContext = buildProductContext(userMessage);
        String finalPrompt = buildFinalPrompt(userMessage, combinedContext);
        try {
            return geminiClient.generateChatWithHistory(SYSTEM_INSTRUCTION, history, finalPrompt);
        } catch (Exception e) {
            log.error("Lỗi khi gọi Gemini: {}", e.getMessage());
            throw e;
        }
    }

    public void chatWithBotStream(String userMessage, List<Map<String, String>> history,
                                  org.springframework.web.servlet.mvc.method.annotation.SseEmitter emitter) {
        String combinedContext = buildProductContext(userMessage);
        String finalPrompt = buildFinalPrompt(userMessage, combinedContext);

        try {
            geminiClient.generateChatStreamWithHistory(SYSTEM_INSTRUCTION, history, finalPrompt, token -> {
                try {
                    emitter.send(org.springframework.web.servlet.mvc.method.annotation.SseEmitter.event().data(token));
                } catch (Exception e) {
                    log.error("Lỗi khi gửi token SSE: {}", e.getMessage());
                }
            });
            emitter.complete();
        } catch (Exception e) {
            log.error("Lỗi khi sinh nội dung stream: {}", e.getMessage());
            try {
                emitter.send(org.springframework.web.servlet.mvc.method.annotation.SseEmitter.event()
                        .data("Xin lỗi, hiện tại tôi đang gặp sự cố. Vui lòng thử lại sau."));
            } catch (Exception ignored) {}
            emitter.completeWithError(e);
        }
    }

    private String buildProductContext(String userMessage) {
        List<Product> filteredProducts = applyRuleBasedFilter(userMessage);

        if (!filteredProducts.isEmpty()) {
            log.info("Rule-based filter tìm được {} sản phẩm phù hợp.", filteredProducts.size());
            return buildContextFromProducts(filteredProducts);
        }

        try {
            double[] queryVector = geminiClient.getEmbeddingFast(userMessage);
            List<VectorDocument> relevantDocs = vectorStore.similaritySearch(queryVector, 5);

            if (relevantDocs != null && !relevantDocs.isEmpty()) {
                List<Long> productIds = new ArrayList<>();
                for (VectorDocument doc : relevantDocs) {
                    Object idObj = doc.getMetadata().get("id");
                    if (idObj instanceof Number) {
                        productIds.add(((Number) idObj).longValue());
                    } else if (idObj != null) {
                        try { productIds.add(Long.parseLong(idObj.toString())); } catch (NumberFormatException ignored) {}
                    }
                }
                if (!productIds.isEmpty()) {
                    List<Product> products = productRepository.findByIdsWithVariantsAndBrand(productIds);
                    String ctx = buildContextFromProducts(products);
                    if (!ctx.isEmpty()) return ctx;
                }
            }
        } catch (Exception e) {
            log.warn("Lỗi khi lấy embedding/vector search, dùng fallback. Chi tiết: {}", e.getMessage());
        }

        return getFallbackProductContext();
    }

    private List<Product> applyRuleBasedFilter(String message) {
        String lower = message.toLowerCase()
                .replaceAll("[.,!?]", "")
                .replaceAll("đồng|vnd|vnđ", "")
                .trim();

        Double maxPrice = null;
        Double minPrice = null;

        Pattern pricePattern = Pattern.compile("(dưới|tầm|khoảng|từ|trên)?\\s*(\\d+[,.]?\\d*)\\s*(triệu|tr|triêu|m)");
        Matcher m = pricePattern.matcher(lower);
        if (m.find()) {
            String qualifier = m.group(1) != null ? m.group(1).trim() : "";
            double amount = Double.parseDouble(m.group(2).replace(",", ".")) * 1_000_000;
            if (qualifier.equals("dưới") || qualifier.equals("tầm") || qualifier.equals("khoảng")) {
                maxPrice = amount * 1.1;
                minPrice = amount * 0.5;
            } else if (qualifier.equals("trên")) {
                minPrice = amount * 0.9;
            } else if (qualifier.equals("từ")) {
                minPrice = amount * 0.9;
            } else {
                maxPrice = amount * 1.15;
                minPrice = amount * 0.6;
            }
        }

        String brand = null;
        String[] brands = {"iphone", "samsung", "xiaomi", "oppo", "vivo", "realme", "redmi", "galaxy"};
        for (String b : brands) {
            if (lower.contains(b)) {
                brand = b;
                break;
            }
        }

        if (maxPrice == null && brand == null) {
            return Collections.emptyList();
        }

        try {
            final Double fMaxPrice = maxPrice;
            final Double fMinPrice = minPrice;
            final String fBrand = brand;

            List<Product> all = productRepository.findAllActiveForAI();
            return all.stream()
                    .filter(p -> {
                        if (fBrand != null && p.getBrand() != null) {
                            String bName = p.getBrand().getName().toLowerCase();
                            boolean brandMatch = bName.contains(fBrand) || fBrand.contains(bName);
                            if (!brandMatch) return false;
                        }
                        if (fMaxPrice != null && p.getPrice() != null) {
                            if (p.getPrice() > fMaxPrice) return false;
                        }
                        if (fMinPrice != null && p.getPrice() != null) {
                            if (p.getPrice() < fMinPrice) return false;
                        }
                        return true;
                    })
                    .limit(8)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.warn("Lỗi rule-based filter: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    private String buildContextFromProducts(List<Product> products) {
        if (products == null || products.isEmpty()) return "";
        List<String> contexts = new ArrayList<>();
        for (Product p : products) {
            String colors = "N/A";
            if (p.getVariants() != null && !p.getVariants().isEmpty()) {
                Set<String> colorSet = p.getVariants().stream()
                        .filter(v -> v.getDeletedAt() == null)
                        .map(v -> v.getColor())
                        .filter(c -> c != null && !c.isEmpty())
                        .collect(java.util.stream.Collectors.toSet());
                if (!colorSet.isEmpty()) colors = String.join(", ", colorSet);
            }
            int stock = p.getTotalStock() != null ? p.getTotalStock() : 0;
            String ctx = String.format("- %s (ID: %d) (IMG: %s) | Giá: %,.0f VNĐ | Hãng: %s | Pin: %s | Chip: %s | Tồn kho: %d | Màu: %s",
                    p.getName(), p.getId(), normalizeImagePath(p.getImage()),
                    p.getPrice() != null ? p.getPrice() : 0,
                    p.getBrand() != null ? p.getBrand().getName() : "N/A",
                    p.getBattery() != null ? p.getBattery() + "mAh" : "N/A",
                    p.getProcessor() != null ? p.getProcessor() : "N/A",
                    stock, colors);
            contexts.add(ctx);
        }
        return String.join("\n", contexts);
    }

    private String buildFinalPrompt(String userMessage, String context) {
        return "CÂU HỎI CỦA KHÁCH HÀNG: \n" + userMessage + "\n\n" +
               STORE_KNOWLEDGE +
               "THÔNG TIN SẢN PHẨM TỪ CỬA HÀNG: \n" + context + "\n\n" +
               "Hãy dựa vào thông tin trên để trả lời khách hàng.";
    }

    private String getFallbackProductContext() {
        if (cachedProductContext == null || System.currentTimeMillis() - lastCacheTime > CACHE_DURATION_MS) {
            List<Product> allProducts = productRepository.findAllActiveForAI();
            if (allProducts.size() > 30) allProducts = allProducts.subList(0, 30);
            cachedProductContext = buildContextFromProducts(allProducts);
            if (cachedProductContext.isEmpty()) {
                cachedProductContext = "Hiện tại không tìm thấy dữ liệu sản phẩm nào phù hợp.";
            } else {
                cachedProductContext += "\n\n(Lưu ý: Trên đây chỉ là một số sản phẩm nổi bật).";
            }
            lastCacheTime = System.currentTimeMillis();
            log.info("Đã làm mới Cache sản phẩm fallback cho Chatbot. Độ dài: {}", cachedProductContext.length());
        }
        return cachedProductContext;
    }

    private String normalizeImagePath(String path) {
        if (path == null) return null;
        path = path.replace("\\", "/");
        if (path.contains("src/assets")) path = path.replace("src/assets", "/images");
        if (!path.startsWith("/images") && !path.startsWith("/uploads") && !path.startsWith("http")) path = "/images/" + path;
        return path;
    }
}
