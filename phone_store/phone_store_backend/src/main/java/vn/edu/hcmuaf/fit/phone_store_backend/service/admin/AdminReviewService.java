package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminReviewDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ReviewFilterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Product;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Review;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ReviewRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ActivityLog;

import java.time.LocalDateTime;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AdminReviewService {
    private final ReviewRepository reviewRepo;
    private final UserRepository userRepo;
    private final ProductRepository productRepo;
    private final ActivityLogService activityLogService;

    public Page<AdminReviewDTO> getAllReviews(ReviewFilterRequest filter, Pageable pageable) {
        return reviewRepo.filterReviews(filter, false, pageable)
                .map(this::convertToDTO);
    }

    public Page<AdminReviewDTO> getDeletedReviews(Pageable pageable) {
        return reviewRepo.findDeletedReviews(pageable)
                .map(this::convertToDTO);
    }

    @Transactional
    public void hideReview(Long id, User staffUser) {
        Review review = reviewRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setHidden(true);
        reviewRepo.save(review);
        try {
            activityLogService.recordActivity(staffUser, ActivityLog.ActionType.REVIEW_HIDE, ActivityLog.ModuleType.REVIEW, review.getId(), review.getId().toString(), "Ẩn đánh giá của người dùng " + review.getUserId(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử hoạt động: " + e.getMessage());
        }
    }

    @Transactional
    public void unhideReview(Long id, User staffUser) {
        Review review = reviewRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setHidden(false);
        reviewRepo.save(review);
        try {
            activityLogService.recordActivity(staffUser, ActivityLog.ActionType.REVIEW_UNHIDE, ActivityLog.ModuleType.REVIEW, review.getId(), review.getId().toString(), "Hiện lại đánh giá của người dùng " + review.getUserId(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử hoạt động: " + e.getMessage());
        }
    }

    @Transactional
    public void deleteReview(Long id, User staffUser) {
        Review review = reviewRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setIsDeleted(true);
        review.setDeletedAt(LocalDateTime.now());
        reviewRepo.save(review);
        try {
            activityLogService.recordActivity(staffUser, ActivityLog.ActionType.REVIEW_DELETE, ActivityLog.ModuleType.REVIEW, review.getId(), review.getId().toString(), "Xóa đánh giá của người dùng " + review.getUserId(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử hoạt động: " + e.getMessage());
        }
    }

    @Transactional
    public void restoreReview(Long id, User staffUser) {
        Review review = reviewRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        if (review.getDeletedAt() != null &&
                review.getDeletedAt().isBefore(LocalDateTime.now().minusDays(7))) {
            throw new RuntimeException("Không thể khôi phục: đánh giá đã bị xóa quá 7 ngày");
        }
        review.setIsDeleted(false);
        review.setDeletedAt(null);
        reviewRepo.save(review);
        try {
            activityLogService.recordActivity(staffUser, ActivityLog.ActionType.REVIEW_RESTORE, ActivityLog.ModuleType.REVIEW, review.getId(), review.getId().toString(), "Khôi phục đánh giá của người dùng " + review.getUserId(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử hoạt động: " + e.getMessage());
        }
    }

    private AdminReviewDTO convertToDTO(Review r) {
        AdminReviewDTO dto = new AdminReviewDTO();
        dto.setId(r.getId());
        dto.setUserId(r.getUserId());
        User user = userRepo.findById(r.getUserId()).orElse(null);
        dto.setUserName(user != null ? user.getFullName() : "Ẩn danh");
        dto.setProductId(r.getProductId());
        Product product = productRepo.findById(r.getProductId()).orElse(null);
        dto.setProductName(product != null ? product.getName() : "Sản phẩm");
        dto.setRating(r.getRating());
        dto.setComment(r.getComment());
        dto.setCreatedAt(r.getCreatedAt());
        dto.setHidden(r.getHidden() != null && r.getHidden());
        dto.setDeletedAt(r.getDeletedAt());
        dto.setReply(r.getReply());
        dto.setRepliedBy(r.getRepliedBy());
        dto.setRepliedAt(r.getRepliedAt());
        dto.setApproved(r.getApproved() != null && r.getApproved());
        return dto;
    }

    @Transactional
    public void approveReview(Long id, User staffUser) {
        Review review = reviewRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setApproved(true);
        reviewRepo.save(review);

        productRepo.updateAverageRating(review.getProductId());

        try {
            activityLogService.recordActivity(staffUser, ActivityLog.ActionType.REVIEW_APPROVE, ActivityLog.ModuleType.REVIEW, review.getId(), review.getId().toString(), "Duyệt đánh giá của người dùng " + review.getUserId(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử hoạt động: " + e.getMessage());
        }
    }

    @Transactional
    public void replyReview(Long id, String replyContent, User staffUser) {
        Review review = reviewRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setReply(replyContent);
        review.setRepliedBy("Phone Store");
        review.setRepliedAt(LocalDateTime.now());
        reviewRepo.save(review);
        try {
            activityLogService.recordActivity(staffUser, ActivityLog.ActionType.REVIEW_REPLY, ActivityLog.ModuleType.REVIEW, review.getId(), review.getId().toString(), "Trả lời đánh giá của người dùng " + review.getUserId(), null, null, null, null);
        } catch (Exception e) {
            System.err.println("Lỗi lưu lịch sử hoạt động: " + e.getMessage());
        }
    }
}
