package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.ReviewDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Review;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ReviewRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ReviewService {
    private final ReviewRepository reviewRepo;
    private final OrderService orderService;
    private final UserService userService;
    private final ProductRepository productRepository;

    @Transactional
    public Review createReview(Long userId, Long orderId, Long productId, Integer rating, String comment) {
        Order order = orderService.getOrderById(orderId);
        if (!order.getUserId().equals(userId)) {
            throw new RuntimeException("Bạn không phải chủ đơn hàng");
        }
        if (!"DELIVERED".equals(order.getOrderStatus())) {
            throw new RuntimeException("Chỉ có thể đánh giá khi đơn hàng đã giao thành công");
        }

        if (order.getDeliveredAt() != null) {
            if (LocalDateTime.now().isAfter(order.getDeliveredAt().plusDays(7))) {
                throw new RuntimeException("Đã quá 7 ngày kể từ khi nhận hàng, không thể đánh giá");
            }
        }

        if (reviewRepo.existsByOrderIdAndProductId(orderId, productId)) {
            throw new RuntimeException("Sản phẩm này đã được đánh giá cho đơn hàng này rồi (không thể đánh giá lại kể cả khi đã xóa)");
        }

        Review review = new Review();
        review.setUserId(userId);
        review.setOrderId(orderId);
        review.setProductId(productId);
        review.setRating(rating);
        review.setComment(comment);
        review.setCreatedAt(LocalDateTime.now());
        review.setApproved(false);
        review = reviewRepo.save(review);
        return review;
    }

    public List<Review> getReviewsByOrderId(Long orderId) {
        return reviewRepo.findByOrderId(orderId);
    }

    public List<ReviewDTO> getReviewsByProductIdWithUserNames(Long productId) {
        List<Review> reviews = reviewRepo.findByProductIdAndApprovedTrue(productId);
        return reviews.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    public Page<ReviewDTO> getReviewsByUserId(Long userId, Pageable pageable) {
        return reviewRepo.findByUserIdAndIsDeletedFalseOrderByCreatedAtDesc(userId, pageable)
                .map(this::convertToDTO);
    }

    private ReviewDTO convertToDTO(Review review) {
        ReviewDTO dto = new ReviewDTO();
        dto.setId(review.getId());
        dto.setUserId(review.getUserId());
        dto.setOrderId(review.getOrderId());
        dto.setProductId(review.getProductId());
        dto.setRating(review.getRating());
        dto.setComment(review.getComment());
        dto.setCreatedAt(review.getCreatedAt().toString());
        dto.setReply(review.getReply());
        dto.setRepliedBy(review.getRepliedBy());
        dto.setRepliedAt(review.getRepliedAt() != null ? review.getRepliedAt().toString() : null);
        dto.setApproved(review.getApproved());
        User user = userService.getUserById(review.getUserId());
        dto.setUserName(user != null ? user.getFullName() : "Người dùng");

        vn.edu.hcmuaf.fit.phone_store_backend.entity.Product product = productRepository.findById(review.getProductId()).orElse(null);
        dto.setProductName(product != null ? product.getName() : "Sản phẩm");

        return dto;
    }

    public Review getReviewById(Long id) {
        return reviewRepo.findById(id).orElseThrow(() -> new RuntimeException("Không tìm thấy đánh giá"));
    }

    @Transactional
    public void deleteReview(Long id) {
        Review review = getReviewById(id);
        Long productId = review.getProductId();
        review.setIsDeleted(true);
        review.setDeletedAt(LocalDateTime.now());
        reviewRepo.save(review);
        productRepository.updateAverageRating(productId);
    }

    @Transactional
    public void deleteReviewByUser(Long id, Long userId) {
        Review review = getReviewById(id);
        if (!review.getUserId().equals(userId)) {
            throw new RuntimeException("Bạn không có quyền xóa đánh giá này");
        }
        Long productId = review.getProductId();
        review.setIsDeleted(true);
        review.setDeletedAt(LocalDateTime.now());
        reviewRepo.save(review);
        productRepository.updateAverageRating(productId);
    }

    @Transactional
    public Review replyReview(Long id, String replyContent) {
        Review review = getReviewById(id);
        review.setReply(replyContent);
        review.setRepliedBy("Phone Store");
        review.setRepliedAt(LocalDateTime.now());
        return reviewRepo.save(review);
    }
}