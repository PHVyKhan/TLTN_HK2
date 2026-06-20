package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminOrderDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.AdminOrderService;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SALES_STAFF', 'SUPPORT_STAFF')")
public class AdminOrderController {
    private final AdminOrderService orderService;

    @GetMapping
    public ResponseEntity<Page<AdminOrderDTO>> getOrders(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(orderService.getAllOrders(status, keyword, from, to, pageable));
    }

    @GetMapping("/filter")
    public ResponseEntity<Page<AdminOrderDTO>> getOrdersWithFilters(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(required = false) Double minTotal,
            @RequestParam(required = false) Double maxTotal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(orderService.getOrdersWithFilters(status, paymentStatus, keyword, from, to, minTotal, maxTotal, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminOrderDTO> getOrderDetail(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.getOrderDetail(id));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestParam String status,
            @RequestParam(required = false) String note,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        orderService.updateOrderStatus(id, status, note, userDetails.getUser());
        return ResponseEntity.ok("Cập nhật trạng thái thành công");
    }

    @PutMapping("/{id}/confirm-cancel")
    public ResponseEntity<?> confirmCancel(
            @PathVariable Long id,
            @RequestParam boolean approve,
            @RequestParam(required = false) String note,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        orderService.confirmCancelRequest(id, approve, note, userDetails.getUser());
        return ResponseEntity.ok(approve ? "Đã xác nhận hủy đơn hàng" : "Đã từ chối yêu cầu hủy");
    }

    @PutMapping("/{id}/confirm-return")
    public ResponseEntity<?> confirmReturn(
            @PathVariable Long id,
            @RequestParam boolean approve,
            @RequestParam(required = false) String note,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        orderService.confirmReturnRequest(id, approve, note, userDetails.getUser());
        return ResponseEntity.ok(approve ? "Đã duyệt yêu cầu trả hàng" : "Đã từ chối yêu cầu trả hàng");
    }
}
