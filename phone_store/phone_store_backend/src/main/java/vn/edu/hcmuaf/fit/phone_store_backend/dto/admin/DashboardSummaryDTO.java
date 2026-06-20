package vn.edu.hcmuaf.fit.phone_store_backend.dto.admin;

import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class DashboardSummaryDTO {
    private Double revenue;
    private Double revenueToday;
    private Double revenueWeek;
    private Double revenueMonth;
    private Double revenueAllTime;
    private Long ordersCount;
    private Long productsSold;
    private Long newCustomers;

    private Double previousRevenue;
    private Long previousOrdersCount;
    private Long previousProductsSold;
    private Long previousNewCustomers;
    private Double growthRevenue;
    private Double growthOrders;
    private Double growthProductsSold;
    private Double growthCustomers;

    private Map<String, Long> membershipDistribution;

    private List<TopProductDTO> topProducts;
    private List<TopCustomerDTO> topCustomers;
    private List<LowStockProductDTO> lowStockProducts;
}
