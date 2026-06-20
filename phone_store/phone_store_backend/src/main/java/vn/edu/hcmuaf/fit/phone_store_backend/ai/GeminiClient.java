package vn.edu.hcmuaf.fit.phone_store_backend.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiClient {

    @Value("${spring.ai.gemini.api-key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String EMBEDDING_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent";
    private static final String CHAT_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    public double[] getEmbedding(String text) {
        int maxAttempts = 3;
        long backoffMs = 12000;
        Exception lastException = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                String url = EMBEDDING_URL + "?key=" + apiKey;

                ObjectNode root = objectMapper.createObjectNode();
                root.put("model", "models/gemini-embedding-001");

                ObjectNode content = objectMapper.createObjectNode();
                ArrayNode parts = objectMapper.createArrayNode();
                ObjectNode part = objectMapper.createObjectNode();
                part.put("text", text);
                parts.add(part);
                content.set("parts", parts);
                root.set("content", content);

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);
                HttpEntity<String> request = new HttpEntity<>(objectMapper.writeValueAsString(root), headers);

                ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

                JsonNode responseJson = objectMapper.readTree(response.getBody());
                JsonNode valuesNode = responseJson.path("embedding").path("values");

                if (valuesNode.isArray()) {
                    double[] vector = new double[valuesNode.size()];
                    for (int i = 0; i < valuesNode.size(); i++) {
                        vector[i] = valuesNode.get(i).asDouble();
                    }
                    return vector;
                }
            } catch (org.springframework.web.client.HttpStatusCodeException e) {
                lastException = e;
                log.warn("Lỗi khi gọi API Embedding của Gemini (lần thử {}/{}): HTTP {} - {}",
                        attempt, maxAttempts, e.getStatusCode(), e.getResponseBodyAsString());

                int statusCode = e.getStatusCode().value();
                if (statusCode == 429 || statusCode == 503 || statusCode == 502 || statusCode == 504 || statusCode == 500) {
                    if (attempt < maxAttempts) {
                        try {
                            Thread.sleep(backoffMs * attempt);
                        } catch (InterruptedException ie) {
                            Thread.currentThread().interrupt();
                            break;
                        }
                        continue;
                    }
                }
                break;
            } catch (Exception e) {
                lastException = e;
                log.warn("Lỗi không mong muốn khi gọi API Embedding của Gemini (lần thử {}/{}): {}",
                        attempt, maxAttempts, e.getMessage());
                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                    continue;
                }
                break;
            }
        }

        log.error("Thất bại hoàn toàn sau {} lần thử gọi API Embedding của Gemini. Lỗi cuối cùng: ", maxAttempts, lastException);
        return new double[0];
    }

    public double[] getEmbeddingFast(String text) {
        try {
            String url = EMBEDDING_URL + "?key=" + apiKey;

            ObjectNode root = objectMapper.createObjectNode();
            root.put("model", "models/gemini-embedding-001");

            ObjectNode content = objectMapper.createObjectNode();
            ArrayNode parts = objectMapper.createArrayNode();
            ObjectNode part = objectMapper.createObjectNode();
            part.put("text", text);
            parts.add(part);
            content.set("parts", parts);
            root.set("content", content);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> request = new HttpEntity<>(objectMapper.writeValueAsString(root), headers);

            ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

            JsonNode responseJson = objectMapper.readTree(response.getBody());
            JsonNode valuesNode = responseJson.path("embedding").path("values");

            if (valuesNode.isArray()) {
                double[] vector = new double[valuesNode.size()];
                for (int i = 0; i < valuesNode.size(); i++) {
                    vector[i] = valuesNode.get(i).asDouble();
                }
                return vector;
            }
        } catch (Exception e) {
            log.warn("Lỗi khi lấy embedding fast: {}", e.getMessage());
            throw new RuntimeException("Lỗi lấy Embedding: " + e.getMessage(), e);
        }
        throw new RuntimeException("Không tìm thấy giá trị embedding trong phản hồi.");
    }

    public String generateChatWithHistory(String systemInstruction, List<java.util.Map<String, String>> history, String userPrompt) {
        int maxAttempts = 3;
        long backoffMs = 1000;
        Exception lastException = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                String url = CHAT_URL + "?key=" + apiKey;
                ObjectNode root = objectMapper.createObjectNode();

                if (systemInstruction != null && !systemInstruction.isEmpty()) {
                    ObjectNode sysNode = objectMapper.createObjectNode();
                    ArrayNode sysParts = objectMapper.createArrayNode();
                    ObjectNode sysPart = objectMapper.createObjectNode();
                    sysPart.put("text", systemInstruction);
                    sysParts.add(sysPart);
                    sysNode.set("parts", sysParts);
                    root.set("system_instruction", sysNode);
                }

                ArrayNode contents = objectMapper.createArrayNode();

                if (history != null) {
                    for (java.util.Map<String, String> msg : history) {
                        String role = msg.getOrDefault("role", "user");
                        String text = msg.getOrDefault("content", "");
                        ObjectNode msgNode = objectMapper.createObjectNode();
                        msgNode.put("role", role);
                        ArrayNode msgParts = objectMapper.createArrayNode();
                        ObjectNode msgPart = objectMapper.createObjectNode();
                        msgPart.put("text", text);
                        msgParts.add(msgPart);
                        msgNode.set("parts", msgParts);
                        contents.add(msgNode);
                    }
                }

                ObjectNode userNode = objectMapper.createObjectNode();
                userNode.put("role", "user");
                ArrayNode userParts = objectMapper.createArrayNode();
                ObjectNode userPart = objectMapper.createObjectNode();
                userPart.put("text", userPrompt);
                userParts.add(userPart);
                userNode.set("parts", userParts);
                contents.add(userNode);
                root.set("contents", contents);

                ObjectNode config = objectMapper.createObjectNode();
                config.put("temperature", 0.3);
                root.set("generationConfig", config);

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);
                HttpEntity<String> request = new HttpEntity<>(objectMapper.writeValueAsString(root), headers);
                ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);
                JsonNode responseJson = objectMapper.readTree(response.getBody());
                return responseJson.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();

            } catch (org.springframework.web.client.HttpStatusCodeException e) {
                lastException = e;
                log.warn("Lỗi API Chat+History Gemini (lần {}/{}): HTTP {} - {}", attempt, maxAttempts, e.getStatusCode(), e.getResponseBodyAsString());
                int sc = e.getStatusCode().value();
                if ((sc == 429 || sc == 503 || sc == 502 || sc == 504 || sc == 500) && attempt < maxAttempts) {
                    try { Thread.sleep(backoffMs * attempt); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
                } else break;
            } catch (Exception e) {
                lastException = e;
                log.warn("Lỗi không mong muốn API Chat+History (lần {}/{}): {}", attempt, maxAttempts, e.getMessage());
                if (attempt < maxAttempts) {
                    try { Thread.sleep(backoffMs * attempt); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
                } else break;
            }
        }
        log.error("Thất bại hoàn toàn sau {} lần thử API Chat+History. Lỗi: ", maxAttempts, lastException);
        return "Xin lỗi, hiện tại tôi đang gặp sự cố. Vui lòng thử lại sau.";
    }

    public void generateChatStreamWithHistory(String systemInstruction, List<java.util.Map<String, String>> history,
                                              String userPrompt, java.util.function.Consumer<String> onTokenReceived) {
        int maxAttempts = 3;
        long backoffMs = 1000;
        Exception lastException = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?key=" + apiKey;
                ObjectNode root = objectMapper.createObjectNode();

                if (systemInstruction != null && !systemInstruction.isEmpty()) {
                    ObjectNode sysNode = objectMapper.createObjectNode();
                    ArrayNode sysParts = objectMapper.createArrayNode();
                    ObjectNode sysPart = objectMapper.createObjectNode();
                    sysPart.put("text", systemInstruction);
                    sysParts.add(sysPart);
                    sysNode.set("parts", sysParts);
                    root.set("system_instruction", sysNode);
                }

                ArrayNode contents = objectMapper.createArrayNode();
                if (history != null) {
                    for (java.util.Map<String, String> msg : history) {
                        String role = msg.getOrDefault("role", "user");
                        String text = msg.getOrDefault("content", "");
                        ObjectNode msgNode = objectMapper.createObjectNode();
                        msgNode.put("role", role);
                        ArrayNode msgParts = objectMapper.createArrayNode();
                        ObjectNode msgPart = objectMapper.createObjectNode();
                        msgPart.put("text", text);
                        msgParts.add(msgPart);
                        msgNode.set("parts", msgParts);
                        contents.add(msgNode);
                    }
                }
                ObjectNode userNode = objectMapper.createObjectNode();
                userNode.put("role", "user");
                ArrayNode userParts = objectMapper.createArrayNode();
                ObjectNode userPart = objectMapper.createObjectNode();
                userPart.put("text", userPrompt);
                userParts.add(userPart);
                userNode.set("parts", userParts);
                contents.add(userNode);
                root.set("contents", contents);

                ObjectNode config = objectMapper.createObjectNode();
                config.put("temperature", 0.3);
                root.set("generationConfig", config);

                String requestBody = objectMapper.writeValueAsString(root);

                restTemplate.execute(url, org.springframework.http.HttpMethod.POST,
                    req -> {
                        req.getHeaders().setContentType(MediaType.APPLICATION_JSON);
                        req.getBody().write(requestBody.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    },
                    response -> {
                        if (!response.getStatusCode().is2xxSuccessful()) {
                            byte[] bodyBytes = response.getBody().readAllBytes();
                            throw new org.springframework.web.client.HttpServerErrorException(response.getStatusCode(), response.getStatusText(), bodyBytes, java.nio.charset.StandardCharsets.UTF_8);
                        }
                        try (java.io.InputStream inputStream = response.getBody();
                             com.fasterxml.jackson.core.JsonParser parser = objectMapper.getFactory().createParser(inputStream)) {
                            if (parser.nextToken() == com.fasterxml.jackson.core.JsonToken.START_ARRAY) {
                                while (parser.nextToken() == com.fasterxml.jackson.core.JsonToken.START_OBJECT) {
                                    JsonNode node = objectMapper.readTree(parser);
                                    String text = node.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();
                                    if (text != null && !text.isEmpty()) onTokenReceived.accept(text);
                                }
                            }
                        }
                        return null;
                    }
                );
                return;
            } catch (org.springframework.web.client.HttpStatusCodeException e) {
                lastException = e;
                log.warn("Lỗi API Stream+History Gemini (lần {}/{}): HTTP {}", attempt, maxAttempts, e.getStatusCode());
                int sc = e.getStatusCode().value();
                if ((sc == 429 || sc == 503 || sc == 502 || sc == 504 || sc == 500) && attempt < maxAttempts) {
                    try { Thread.sleep(backoffMs * attempt); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
                } else break;
            } catch (Exception e) {
                lastException = e;
                log.warn("Lỗi không mong muốn Stream+History (lần {}/{}): {}", attempt, maxAttempts, e.getMessage());
                if (attempt < maxAttempts) {
                    try { Thread.sleep(backoffMs * attempt); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); break; }
                } else break;
            }
        }
        log.error("Thất bại hoàn toàn Stream+History sau {} lần. Lỗi: ", maxAttempts, lastException);
        onTokenReceived.accept("Xin lỗi, hiện tại tôi đang gặp sự cố. Vui lòng thử lại sau.");
    }

    public String generateChat(String systemInstruction, String userPrompt) {
        int maxAttempts = 3;
        long backoffMs = 1000;
        Exception lastException = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                String url = CHAT_URL + "?key=" + apiKey;

                ObjectNode root = objectMapper.createObjectNode();

                if (systemInstruction != null && !systemInstruction.isEmpty()) {
                    ObjectNode sysNode = objectMapper.createObjectNode();
                    ArrayNode sysParts = objectMapper.createArrayNode();
                    ObjectNode sysPart = objectMapper.createObjectNode();
                    sysPart.put("text", systemInstruction);
                    sysParts.add(sysPart);
                    sysNode.set("parts", sysParts);
                    root.set("system_instruction", sysNode);
                }

                ArrayNode contents = objectMapper.createArrayNode();
                ObjectNode contentNode = objectMapper.createObjectNode();
                contentNode.put("role", "user");
                ArrayNode parts = objectMapper.createArrayNode();
                ObjectNode part = objectMapper.createObjectNode();
                part.put("text", userPrompt);
                parts.add(part);
                contentNode.set("parts", parts);
                contents.add(contentNode);
                root.set("contents", contents);

                ObjectNode config = objectMapper.createObjectNode();
                config.put("temperature", 0.3);
                root.set("generationConfig", config);

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);
                HttpEntity<String> request = new HttpEntity<>(objectMapper.writeValueAsString(root), headers);

                ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);

                JsonNode responseJson = objectMapper.readTree(response.getBody());
                return responseJson.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();

            } catch (org.springframework.web.client.HttpStatusCodeException e) {
                lastException = e;
                log.warn("Lỗi khi gọi API Chat của Gemini (lần thử {}/{}): HTTP {} - {}",
                        attempt, maxAttempts, e.getStatusCode(), e.getResponseBodyAsString());

                int statusCode = e.getStatusCode().value();
                if (statusCode == 429 || statusCode == 503 || statusCode == 502 || statusCode == 504 || statusCode == 500) {
                    if (attempt < maxAttempts) {
                        try {
                            Thread.sleep(backoffMs * attempt);
                        } catch (InterruptedException ie) {
                            Thread.currentThread().interrupt();
                            break;
                        }
                        continue;
                    }
                }
                break;
            } catch (Exception e) {
                lastException = e;
                log.warn("Lỗi không mong muốn khi gọi API Chat của Gemini (lần thử {}/{}): {}",
                        attempt, maxAttempts, e.getMessage());
                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                    continue;
                }
                break;
            }
        }

        log.error("Thất bại hoàn toàn sau {} lần thử gọi API Chat của Gemini. Lỗi cuối cùng: ", maxAttempts, lastException);
        return "Xin lỗi, hiện tại tôi đang gặp sự cố khi kết nối với máy chủ AI. Vui lòng thử lại sau.";
    }

    public void generateChatStream(String systemInstruction, String userPrompt, java.util.function.Consumer<String> onTokenReceived) {
        int maxAttempts = 3;
        long backoffMs = 1000;
        Exception lastException = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?key=" + apiKey;

                ObjectNode root = objectMapper.createObjectNode();

                if (systemInstruction != null && !systemInstruction.isEmpty()) {
                    ObjectNode sysNode = objectMapper.createObjectNode();
                    ArrayNode sysParts = objectMapper.createArrayNode();
                    ObjectNode sysPart = objectMapper.createObjectNode();
                    sysPart.put("text", systemInstruction);
                    sysParts.add(sysPart);
                    sysNode.set("parts", sysParts);
                    root.set("system_instruction", sysNode);
                }

                ArrayNode contents = objectMapper.createArrayNode();
                ObjectNode contentNode = objectMapper.createObjectNode();
                contentNode.put("role", "user");
                ArrayNode parts = objectMapper.createArrayNode();
                ObjectNode part = objectMapper.createObjectNode();
                part.put("text", userPrompt);
                parts.add(part);
                contentNode.set("parts", parts);
                contents.add(contentNode);
                root.set("contents", contents);

                ObjectNode config = objectMapper.createObjectNode();
                config.put("temperature", 0.3);
                root.set("generationConfig", config);

                String requestBody = objectMapper.writeValueAsString(root);

                restTemplate.execute(url, org.springframework.http.HttpMethod.POST,
                    request -> {
                        request.getHeaders().setContentType(MediaType.APPLICATION_JSON);
                        request.getBody().write(requestBody.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                    },
                    response -> {
                        if (!response.getStatusCode().is2xxSuccessful()) {
                            byte[] bodyBytes = response.getBody().readAllBytes();
                            String responseBody = new String(bodyBytes, java.nio.charset.StandardCharsets.UTF_8);
                            throw new org.springframework.web.client.HttpServerErrorException(response.getStatusCode(), response.getStatusText(), responseBody.getBytes(), java.nio.charset.StandardCharsets.UTF_8);
                        }

                        try (java.io.InputStream inputStream = response.getBody();
                             com.fasterxml.jackson.core.JsonParser parser = objectMapper.getFactory().createParser(inputStream)) {

                            if (parser.nextToken() == com.fasterxml.jackson.core.JsonToken.START_ARRAY) {
                                while (parser.nextToken() == com.fasterxml.jackson.core.JsonToken.START_OBJECT) {
                                    JsonNode node = objectMapper.readTree(parser);
                                    String text = node.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();
                                    if (text != null && !text.isEmpty()) {
                                        onTokenReceived.accept(text);
                                    }
                                }
                            }
                        }
                        return null;
                    }
                );

                return;

            } catch (org.springframework.web.client.HttpStatusCodeException e) {
                lastException = e;
                log.warn("Lỗi khi gọi API Chat Stream của Gemini (lần thử {}/{}): HTTP {} - {}",
                        attempt, maxAttempts, e.getStatusCode(), e.getResponseBodyAsString());

                int statusCode = e.getStatusCode().value();
                if (statusCode == 429 || statusCode == 503 || statusCode == 502 || statusCode == 504 || statusCode == 500) {
                    if (attempt < maxAttempts) {
                        try {
                            Thread.sleep(backoffMs * attempt);
                        } catch (InterruptedException ie) {
                            Thread.currentThread().interrupt();
                            break;
                        }
                        continue;
                    }
                }
                break;
            } catch (Exception e) {
                lastException = e;
                log.warn("Lỗi không mong muốn khi gọi API Chat Stream của Gemini (lần thử {}/{}): {}",
                        attempt, maxAttempts, e.getMessage());
                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(backoffMs * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                    continue;
                }
                break;
            }
        }

        log.error("Thất bại hoàn toàn sau {} lần thử gọi API Chat Stream của Gemini. Lỗi cuối cùng: ", maxAttempts, lastException);
        onTokenReceived.accept("Xin lỗi, hiện tại tôi đang gặp sự cố khi kết nối với máy chủ AI. Vui lòng thử lại sau.");
    }
}
