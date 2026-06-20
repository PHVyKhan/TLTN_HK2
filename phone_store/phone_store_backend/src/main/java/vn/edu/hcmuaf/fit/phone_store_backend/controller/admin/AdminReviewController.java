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
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminReviewDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ReviewFilterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.AdminReviewService;

@RestController
@RequestMapping("/api/admin/reviews")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_STAFF')")
public class AdminReviewController {
    private final AdminReviewService reviewService;

    @PostMapping("/filter")
    public ResponseEntity<Page<AdminReviewDTO>> getReviews(
            @RequestBody(required = false) ReviewFilterRequest filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        if (filter == null) filter = new ReviewFilterRequest();
        return ResponseEntity.ok(reviewService.getAllReviews(filter, pageable));
    }

    @GetMapping("/deleted")
    public ResponseEntity<Page<AdminReviewDTO>> getDeletedReviews(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(reviewService.getDeletedReviews(pageable));
    }

    @PutMapping("/{id}/hide")
    public ResponseEntity<?> hideReview(@PathVariable Long id, @AuthenticationPrincipal vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl userDetails) {
        reviewService.hideReview(id, userDetails.getUser());
        return ResponseEntity.ok("Đã ẩn đánh giá");
    }

    @PutMapping("/{id}/unhide")
    public ResponseEntity<?> unhideReview(@PathVariable Long id, @AuthenticationPrincipal vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl userDetails) {
        reviewService.unhideReview(id, userDetails.getUser());
        return ResponseEntity.ok("Đã hiện đánh giá");
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approveReview(@PathVariable Long id, @AuthenticationPrincipal vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl userDetails) {
        reviewService.approveReview(id, userDetails.getUser());
        return ResponseEntity.ok("Đã duyệt đánh giá");
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteReview(@PathVariable Long id, @AuthenticationPrincipal vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl userDetails) {
        reviewService.deleteReview(id, userDetails.getUser());
        return ResponseEntity.ok("Đã xóa đánh giá");
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<?> restoreReview(@PathVariable Long id, @AuthenticationPrincipal vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl userDetails) {
        try {
            reviewService.restoreReview(id, userDetails.getUser());
            return ResponseEntity.ok("Khôi phục đánh giá thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{id}/reply")
    public ResponseEntity<?> replyReview(@PathVariable Long id, @RequestBody java.util.Map<String, String> payload, @AuthenticationPrincipal vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl userDetails) {
        String replyContent = payload.get("reply");
        if (replyContent == null || replyContent.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Nội dung trả lời không được để trống");
        }
        reviewService.replyReview(id, replyContent, userDetails.getUser());
        return ResponseEntity.ok("Đã trả lời đánh giá");
    }
}
