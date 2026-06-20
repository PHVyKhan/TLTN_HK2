package vn.edu.hcmuaf.fit.phone_store_backend.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.File;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Component
public class SimpleVectorStore {

    private List<VectorDocument> documents = new ArrayList<>();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final String STORE_FILE_PATH = "vector_store.json";

    public SimpleVectorStore() {
        loadFromFile();
    }

    public void addDocuments(List<VectorDocument> newDocs) {

        for (VectorDocument doc : newDocs) {
            documents.removeIf(d -> d.getId().equals(doc.getId()));
            documents.add(doc);
        }
        saveToFile();
    }

    public List<VectorDocument> similaritySearch(double[] queryVector, int topK) {
        if (queryVector == null || queryVector.length == 0 || documents.isEmpty()) {
            return new ArrayList<>();
        }

        return documents.stream()
                .sorted(Comparator.comparingDouble((VectorDocument doc) -> cosineSimilarity(queryVector, doc.getVector())).reversed())
                .limit(topK)
                .collect(Collectors.toList());
    }

    private double cosineSimilarity(double[] vec1, double[] vec2) {
        if (vec1.length != vec2.length) return 0.0;
        double dotProduct = 0.0;
        double normA = 0.0;
        double normB = 0.0;
        for (int i = 0; i < vec1.length; i++) {
            dotProduct += vec1[i] * vec2[i];
            normA += vec1[i] * vec1[i];
            normB += vec2[i] * vec2[i];
        }
        if (normA == 0 || normB == 0) return 0.0;
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }

    private void saveToFile() {
        try {
            File file = new File(STORE_FILE_PATH);
            objectMapper.writeValue(file, documents);
            log.info("Đã lưu {} documents vào {}", documents.size(), STORE_FILE_PATH);
        } catch (Exception e) {
            log.error("Lỗi khi lưu VectorStore vào file: ", e);
        }
    }

    private void loadFromFile() {
        try {
            File file = new File(STORE_FILE_PATH);
            if (file.exists()) {
                documents = objectMapper.readValue(file, new TypeReference<List<VectorDocument>>() {});
                log.info("Đã load {} documents từ {}", documents.size(), STORE_FILE_PATH);
            }
        } catch (Exception e) {
            log.error("Lỗi khi load VectorStore từ file: ", e);
        }
    }

    public int getDocumentCount() {
        return documents.size();
    }

    public boolean hasDocument(String id) {
        return documents.stream().anyMatch(d -> d.getId().equals(id));
    }
}
