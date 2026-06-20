package vn.edu.hcmuaf.fit.phone_store_backend.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final DataIngestionService dataIngestionService;

    @PostMapping
    public ResponseEntity<?> chat(@RequestBody Map<String, Object> request) {
        String message = (String) request.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Tin nhắn không được để trống"));
        }

        @SuppressWarnings("unchecked")
        List<Map<String, String>> history = (List<Map<String, String>>) request.getOrDefault("history", new ArrayList<>());

        String response = chatService.chatWithBot(message, history);
        Map<String, String> result = new HashMap<>();
        result.put("reply", response);
        return ResponseEntity.ok(result);
    }

    @PostMapping(value = "/stream", produces = org.springframework.http.MediaType.TEXT_EVENT_STREAM_VALUE)
    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter streamChat(
            @RequestBody Map<String, Object> request) {

        String message = (String) request.get("message");
        @SuppressWarnings("unchecked")
        List<Map<String, String>> history = (List<Map<String, String>>) request.getOrDefault("history", new ArrayList<>());

        org.springframework.web.servlet.mvc.method.annotation.SseEmitter emitter =
                new org.springframework.web.servlet.mvc.method.annotation.SseEmitter(60000L);

        new Thread(() -> {
            try {
                chatService.chatWithBotStream(message, history, emitter);
            } catch (Exception e) {
                emitter.completeWithError(e);
            }
        }).start();

        return emitter;
    }

    @PostMapping("/ingest")
    public ResponseEntity<?> ingestData() {
        String result = dataIngestionService.ingestAllProducts();
        return ResponseEntity.ok(Map.of("message", result));
    }
}
