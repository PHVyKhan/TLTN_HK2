package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.DashboardSummaryDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.TopProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.TopCustomerDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.RecentOrderDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.DashboardService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'WAREHOUSE_MANAGER', 'SALES_STAFF', 'SUPPORT_STAFF')")
public class DashboardController {
    private final DashboardService dashboardService;

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryDTO> getSummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getSummary(from, to));
    }

    @GetMapping("/revenue-chart")
    public ResponseEntity<?> getRevenueChart(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getRevenueChart(from, to));
    }

    @GetMapping("/status-distribution")
    public ResponseEntity<?> getOrderStatusDistribution(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getOrderStatusDistribution(from, to));
    }

    @GetMapping("/category-distribution")
    public ResponseEntity<?> getCategorySalesDistribution(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getCategorySalesDistribution(from, to));
    }

    @GetMapping("/brand-distribution")
    public ResponseEntity<?> getBrandSalesDistribution(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getBrandSalesDistribution(from, to));
    }

    @GetMapping("/top-products")
    public ResponseEntity<java.util.List<vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.TopProductDTO>> getTopProducts(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) String brandName) {
        return ResponseEntity.ok(dashboardService.getTopProducts(from, to, brandName));
    }

    @GetMapping("/top-customers")
    public ResponseEntity<java.util.List<TopCustomerDTO>> getTopCustomers(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getTopCustomers(from, to));
    }

    @GetMapping("/recent-orders")
    public ResponseEntity<java.util.List<RecentOrderDTO>> getRecentOrders() {
        return ResponseEntity.ok(dashboardService.getRecentOrders());
    }

    @GetMapping("/low-stock")
    public ResponseEntity<java.util.List<vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.LowStockProductDTO>> getLowStockProducts(
            @RequestParam(defaultValue = "5") Integer threshold) {
        return ResponseEntity.ok(dashboardService.getLowStockProducts(threshold, null));
    }

    @GetMapping("/cancelled-returned")
    public ResponseEntity<java.util.List<java.util.Map<String, Object>>> getCancelledReturnedPreview(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(dashboardService.getCancelledReturnedPreview(from, to));
    }
}

