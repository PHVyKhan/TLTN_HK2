package vn.edu.hcmuaf.fit.phone_store_backend.ai;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Product;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataIngestionService {

    private final ProductRepository productRepository;
    private final GeminiClient geminiClient;
    private final SimpleVectorStore vectorStore;


    public String ingestAllProducts() {
        List<Product> products = productRepository.findAll();
        List<VectorDocument> documents = new ArrayList<>();
        int successCount = 0;

        for (Product p : products) {
            if (p.getActive() != null && !p.getActive()) continue;

            String docId = "PROD_" + p.getId();
            if (vectorStore.hasDocument(docId)) {

                continue;
            }

            StringBuilder sb = new StringBuilder();
            sb.append("Sản phẩm: ").append(p.getName()).append(".\n");
            if (p.getBrand() != null) sb.append("Hãng: ").append(p.getBrand().getName()).append(".\n");
            sb.append("Giá bán: ").append(p.getPrice() != null ? String.format("%,.0f", p.getPrice()) + " VNĐ" : "Đang cập nhật").append(".\n");
            if (p.getScreen() != null) sb.append("Màn hình: ").append(p.getScreen()).append(".\n");
            if (p.getProcessor() != null) sb.append("Chip/Vi xử lý: ").append(p.getProcessor()).append(".\n");
            if (p.getBattery() != null) sb.append("Pin: ").append(p.getBattery()).append(" mAh.\n");
            if (p.getCamera() != null) sb.append("Camera: ").append(p.getCamera()).append(".\n");
            if (p.getDescription() != null) {

                String desc = p.getDescription().replaceAll("<[^>]*>", "");
                if (desc.length() > 300) desc = desc.substring(0, 300) + "...";
                sb.append("Mô tả: ").append(desc).append("\n");
            }

            String textContent = sb.toString();

            try {

                Thread.sleep(4500);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                break;
            }

            double[] vector = geminiClient.getEmbedding(textContent);

            if (vector != null && vector.length > 0) {
                Map<String, Object> meta = new HashMap<>();
                meta.put("id", p.getId());
                meta.put("name", p.getName());
                meta.put("price", p.getPrice());
                meta.put("brand", p.getBrand() != null ? p.getBrand().getName() : "");

                VectorDocument doc = new VectorDocument(docId, textContent, vector, meta);
                documents.add(doc);
                successCount++;
            }
        }

        if (!documents.isEmpty()) {
            vectorStore.addDocuments(documents);
        }

        return "Đã đồng bộ " + successCount + "/" + products.size() + " sản phẩm vào Vector Store.";
    }
}
