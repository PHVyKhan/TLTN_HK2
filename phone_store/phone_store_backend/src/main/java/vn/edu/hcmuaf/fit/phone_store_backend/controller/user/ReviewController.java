package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ReviewDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ReviewRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Review;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.ReviewService;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {
    private final ReviewService reviewService;

    @PostMapping
    public ResponseEntity<?> createReview(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestBody ReviewRequest req) {
        User user = userDetails.getUser();
        try {
            Review review = reviewService.createReview(
                    user.getId(), req.getOrderId(), req.getProductId(),
                    req.getRating(), req.getComment());
            return ResponseEntity.ok(review);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<Review>> getReviewsByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(reviewService.getReviewsByOrderId(orderId));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<List<ReviewDTO>> getReviewsByProduct(@PathVariable Long productId) {
        return ResponseEntity.ok(reviewService.getReviewsByProductIdWithUserNames(productId));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMyReviews(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
        return ResponseEntity.ok(reviewService.getReviewsByUserId(userDetails.getUser().getId(), pageable));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteReview(@AuthenticationPrincipal UserDetailsImpl userDetails, @PathVariable Long id) {
        try {
            reviewService.deleteReviewByUser(id, userDetails.getUser().getId());
            return ResponseEntity.ok("Xóa thành công");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}