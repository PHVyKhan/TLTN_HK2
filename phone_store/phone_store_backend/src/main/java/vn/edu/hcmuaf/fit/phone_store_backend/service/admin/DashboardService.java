package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.DashboardSummaryDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.TopProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.TopCustomerDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.LowStockProductDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.BrandDistributionDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.RecentOrderDTO;

import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DashboardService {
    private final EntityManager entityManager;

    public DashboardSummaryDTO getSummary(LocalDate from, LocalDate to) {
        DashboardSummaryDTO dto = new DashboardSummaryDTO();
        LocalDateTime fromDateTime = from.atStartOfDay();
        LocalDateTime toDateTime = to.atTime(23, 59, 59);

        long daysBetween = ChronoUnit.DAYS.between(from, to) + 1;
        LocalDate prevFrom = from.minusDays(daysBetween);
        LocalDate prevTo = from.minusDays(1);
        LocalDateTime prevFromDT = prevFrom.atStartOfDay();
        LocalDateTime prevToDT = prevTo.atTime(23, 59, 59);

        LocalDate today = LocalDate.now();
        dto.setRevenueToday(calculateRevenueInRange(today, today));
        dto.setRevenueWeek(calculateRevenueInRange(today.minusDays(today.getDayOfWeek().getValue() - 1), today));
        dto.setRevenueMonth(calculateRevenueInRange(today.withDayOfMonth(1), today));
        dto.setRevenueAllTime(calculateRevenueInRange(LocalDate.of(2020, 1, 1), today));

        Double revenue = entityManager.createQuery(
                "SELECT COALESCE(SUM(o.total), 0) FROM Order o WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to",
                Double.class
        ).setParameter("from", fromDateTime).setParameter("to", toDateTime).getSingleResult();

        Long ordersCount = entityManager.createQuery(
                "SELECT COUNT(o) FROM Order o WHERE o.createdAt BETWEEN :from AND :to",
                Long.class
        ).setParameter("from", fromDateTime).setParameter("to", toDateTime).getSingleResult();

        Long productsSold = entityManager.createQuery(
                "SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi JOIN oi.order o WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to",
                Long.class
        ).setParameter("from", fromDateTime).setParameter("to", toDateTime).getSingleResult();

        Long newCustomers = entityManager.createQuery(
                "SELECT COUNT(u) FROM User u WHERE u.createdAt BETWEEN :from AND :to",
                Long.class
        ).setParameter("from", fromDateTime).setParameter("to", toDateTime).getSingleResult();

        Double prevRevenue = entityManager.createQuery(
                "SELECT COALESCE(SUM(o.total), 0) FROM Order o WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to",
                Double.class
        ).setParameter("from", prevFromDT).setParameter("to", prevToDT).getSingleResult();

        Long prevOrders = entityManager.createQuery(
                "SELECT COUNT(o) FROM Order o WHERE o.createdAt BETWEEN :from AND :to",
                Long.class
        ).setParameter("from", prevFromDT).setParameter("to", prevToDT).getSingleResult();

        Long prevProductsSold = entityManager.createQuery(
                "SELECT COALESCE(SUM(oi.quantity), 0) FROM OrderItem oi JOIN oi.order o WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to",
                Long.class
        ).setParameter("from", prevFromDT).setParameter("to", prevToDT).getSingleResult();

        Long prevNewCustomers = entityManager.createQuery(
                "SELECT COUNT(u) FROM User u WHERE u.createdAt BETWEEN :from AND :to",
                Long.class
        ).setParameter("from", prevFromDT).setParameter("to", prevToDT).getSingleResult();

        dto.setRevenue(revenue);
        dto.setOrdersCount(ordersCount);
        dto.setProductsSold(productsSold);
        dto.setNewCustomers(newCustomers);

        dto.setPreviousRevenue(prevRevenue);
        dto.setPreviousOrdersCount(prevOrders);
        dto.setPreviousProductsSold(prevProductsSold);
        dto.setPreviousNewCustomers(prevNewCustomers);

        dto.setGrowthRevenue(calcGrowth(revenue, prevRevenue));
        dto.setGrowthOrders(calcGrowth(ordersCount.doubleValue(), prevOrders.doubleValue()));
        dto.setGrowthProductsSold(calcGrowth(productsSold.doubleValue(), prevProductsSold.doubleValue()));
        dto.setGrowthCustomers(calcGrowth(newCustomers.doubleValue(), prevNewCustomers.doubleValue()));

        List<Object[]> membershipRows = entityManager.createQuery(
                "SELECT u.membershipRank, COUNT(u) FROM User u WHERE u.deleted = false GROUP BY u.membershipRank",
                Object[].class
        ).getResultList();

        Map<String, Long> membershipMap = new LinkedHashMap<>();
        membershipMap.put("BRONZE", 0L);
        membershipMap.put("SILVER", 0L);
        membershipMap.put("GOLD", 0L);
        membershipMap.put("DIAMOND", 0L);
        for (Object[] row : membershipRows) {
            String rank = row[0] != null ? row[0].toString().toUpperCase() : "BRONZE";
            Long cnt = ((Number) row[1]).longValue();
            membershipMap.put(rank, cnt);
        }
        dto.setMembershipDistribution(membershipMap);

        TypedQuery<Object[]> topProductsQuery = entityManager.createQuery(
                "SELECT p.id, p.name, p.image, SUM(oi.quantity), SUM(oi.price * oi.quantity) " +
                        "FROM OrderItem oi JOIN oi.order o JOIN Product p ON oi.productId = p.id " +
                        "WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                        "GROUP BY p.id, p.name, p.image ORDER BY SUM(oi.quantity) DESC",
                Object[].class
        );
        topProductsQuery.setParameter("from", fromDateTime);
        topProductsQuery.setParameter("to", toDateTime);
        topProductsQuery.setMaxResults(10);
        List<Object[]> resultList = topProductsQuery.getResultList();

        List<TopProductDTO> topProducts = new ArrayList<>();
        for (Object[] row : resultList) {
            Long productId = (Long) row[0];
            String productName = (String) row[1];
            String image = (String) row[2];
            Long quantitySold = ((Number) row[3]).longValue();
            Double productRevenue = ((Number) row[4]).doubleValue();
            TopProductDTO dtoItem = new TopProductDTO(productId, productName, quantitySold, productRevenue, image);
            topProducts.add(dtoItem);
        }

        TypedQuery<Object[]> topCustomersQuery = entityManager.createQuery(
                "SELECT u.id, u.fullName, u.email, COUNT(o), SUM(o.total), u.membershipRank " +
                "FROM Order o JOIN User u ON o.userId = u.id " +
                "WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                "GROUP BY u.id, u.fullName, u.email, u.membershipRank " +
                "ORDER BY SUM(o.total) DESC",
                Object[].class
        );
        topCustomersQuery.setParameter("from", fromDateTime);
        topCustomersQuery.setParameter("to", toDateTime);
        topCustomersQuery.setMaxResults(5);
        List<Object[]> customerRows = topCustomersQuery.getResultList();

        List<TopCustomerDTO> topCustomers = new ArrayList<>();
        for (Object[] row : customerRows) {
            Long userId = (Long) row[0];
            String fullName = (String) row[1];
            String email = (String) row[2];
            Long ordersCountVal = ((Number) row[3]).longValue();
            Double totalSpent = ((Number) row[4]).doubleValue();
            String membershipRank = (String) row[5];
            topCustomers.add(new TopCustomerDTO(userId, fullName, email, ordersCountVal, totalSpent, membershipRank));
        }

        List<LowStockProductDTO> lowStockProducts = getLowStockProducts(5, 10);

        dto.setTopProducts(topProducts);
        dto.setTopCustomers(topCustomers);
        dto.setLowStockProducts(lowStockProducts);
        return dto;
    }

    private Double calcGrowth(Double current, Double previous) {
        if (previous == null || previous == 0.0) {
            return current != null && current > 0 ? 100.0 : 0.0;
        }
        return Math.round(((current - previous) / previous) * 10000.0) / 100.0;
    }

    private Double calculateRevenueInRange(LocalDate from, LocalDate to) {
        return entityManager.createQuery(
                "SELECT COALESCE(SUM(o.total), 0) FROM Order o WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to",
                Double.class
        ).setParameter("from", from.atStartOfDay()).setParameter("to", to.atTime(23, 59, 59)).getSingleResult();
    }

    public List<Object[]> getRevenueChart(LocalDate from, LocalDate to) {
        long daysBetween = java.time.temporal.ChronoUnit.DAYS.between(from, to);
        String jpql;
        if (daysBetween > 60) {
            jpql = "SELECT FUNCTION('DATE_FORMAT', o.createdAt, '%Y-%m'), SUM(o.total) " +
                   "FROM Order o WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                   "GROUP BY FUNCTION('DATE_FORMAT', o.createdAt, '%Y-%m') " +
                   "ORDER BY FUNCTION('DATE_FORMAT', o.createdAt, '%Y-%m')";
        } else {
            jpql = "SELECT FUNCTION('DATE', o.createdAt), SUM(o.total) FROM Order o " +
                   "WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                   "GROUP BY FUNCTION('DATE', o.createdAt) ORDER BY FUNCTION('DATE', o.createdAt)";
        }

        return entityManager.createQuery(jpql, Object[].class)
                .setParameter("from", from.atStartOfDay())
                .setParameter("to", to.atTime(23, 59, 59))
                .getResultList();
    }

    public List<Object[]> getOrderStatusDistribution(LocalDate from, LocalDate to) {
        return entityManager.createQuery(
                "SELECT o.orderStatus, COUNT(o) FROM Order o " +
                        "WHERE o.createdAt BETWEEN :from AND :to " +
                        "GROUP BY o.orderStatus",
                Object[].class
        ).setParameter("from", from.atStartOfDay()).setParameter("to", to.atTime(23, 59, 59)).getResultList();
    }

    public List<Object[]> getCategorySalesDistribution(LocalDate from, LocalDate to) {
        return entityManager.createQuery(
                "SELECT c.name, SUM(oi.quantity) " +
                        "FROM OrderItem oi JOIN oi.order o JOIN Product p ON oi.productId = p.id JOIN p.category c " +
                        "WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                        "GROUP BY c.name ORDER BY SUM(oi.quantity) DESC",
                Object[].class
        ).setParameter("from", from.atStartOfDay()).setParameter("to", to.atTime(23, 59, 59)).getResultList();
    }

    public List<BrandDistributionDTO> getBrandSalesDistribution(LocalDate from, LocalDate to) {
        TypedQuery<Object[]> query = entityManager.createQuery(
                "SELECT b.name, COALESCE(SUM(oi.quantity), 0) " +
                "FROM OrderItem oi JOIN oi.order o JOIN Product p ON oi.productId = p.id JOIN p.brand b " +
                "WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                "GROUP BY b.name ORDER BY SUM(oi.quantity) DESC",
                Object[].class
        );
        query.setParameter("from", from.atStartOfDay());
        query.setParameter("to", to.atTime(23, 59, 59));

        List<Object[]> rows = query.getResultList();
        List<BrandDistributionDTO> list = new ArrayList<>();
        for (Object[] row : rows) {
            String brandName = (String) row[0];
            Long sales = ((Number) row[1]).longValue();
            list.add(new BrandDistributionDTO(brandName, sales));
        }
        return list;
    }

    public List<TopProductDTO> getTopProducts(LocalDate from, LocalDate to, String brandName) {
        LocalDateTime fromDT = from.atStartOfDay();
        LocalDateTime toDT = to.atTime(23, 59, 59);

        StringBuilder sb = new StringBuilder("SELECT p.id, p.name, p.image, SUM(oi.quantity), SUM(oi.price * oi.quantity) ");
        sb.append("FROM OrderItem oi JOIN oi.order o JOIN Product p ON oi.productId = p.id ");
        sb.append("WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to ");
        if (brandName != null && !brandName.isEmpty() && !brandName.equals("ALL")) {
            sb.append("AND p.brand.name = :brandName ");
        }
        sb.append("GROUP BY p.id, p.name, p.image ORDER BY SUM(oi.quantity) DESC");

        TypedQuery<Object[]> query = entityManager.createQuery(sb.toString(), Object[].class);
        query.setParameter("from", fromDT);
        query.setParameter("to", toDT);
        if (brandName != null && !brandName.isEmpty() && !brandName.equals("ALL")) {
            query.setParameter("brandName", brandName);
        }
        query.setMaxResults(10);
        List<Object[]> rows = query.getResultList();
        List<TopProductDTO> result = new ArrayList<>();
        for (Object[] row : rows) {
            result.add(new TopProductDTO(
                (Long) row[0],
                (String) row[1],
                ((Number) row[3]).longValue(),
                ((Number) row[4]).doubleValue(),
                (String) row[2]
            ));
        }
        return result;
    }

    public List<TopCustomerDTO> getTopCustomers(LocalDate from, LocalDate to) {
        LocalDateTime fromDT = from.atStartOfDay();
        LocalDateTime toDT = to.atTime(23, 59, 59);
        TypedQuery<Object[]> query = entityManager.createQuery(
                "SELECT u.id, u.fullName, u.email, COUNT(o), SUM(o.total), u.membershipRank " +
                "FROM Order o JOIN User u ON o.userId = u.id " +
                "WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to " +
                "GROUP BY u.id, u.fullName, u.email, u.membershipRank " +
                "ORDER BY SUM(o.total) DESC",
                Object[].class
        );
        query.setParameter("from", fromDT);
        query.setParameter("to", toDT);
        query.setMaxResults(5);
        List<Object[]> rows = query.getResultList();
        List<TopCustomerDTO> result = new ArrayList<>();
        for (Object[] row : rows) {
            result.add(new TopCustomerDTO(
                (Long) row[0],
                (String) row[1],
                (String) row[2],
                ((Number) row[3]).longValue(),
                ((Number) row[4]).doubleValue(),
                (String) row[5]
            ));
        }
        return result;
    }

    public List<RecentOrderDTO> getRecentOrders() {
        TypedQuery<Object[]> query = entityManager.createQuery(
                "SELECT o.id, o.orderCode, u.fullName, o.createdAt, o.total, o.orderStatus, o.paymentStatus " +
                "FROM Order o JOIN User u ON o.userId = u.id " +
                "ORDER BY o.createdAt DESC",
                Object[].class
        );
        query.setMaxResults(10);
        List<Object[]> rows = query.getResultList();
        List<RecentOrderDTO> result = new ArrayList<>();
        for (Object[] row : rows) {
            result.add(new RecentOrderDTO(
                (Long) row[0],
                (String) row[1],
                (String) row[2],
                (LocalDateTime) row[3],
                ((Number) row[4]).doubleValue(),
                (String) row[5],
                (String) row[6]
            ));
        }
        return result;
    }

    public List<LowStockProductDTO> getLowStockProducts(Integer threshold, Integer limit) {
        if (threshold == null) threshold = 5;
        TypedQuery<Object[]> lowStockQuery = entityManager.createQuery(
                "SELECT pv.product.id, pv.id, pv.product.name, pv.color, pv.ram, pv.rom, pv.stock, pv.image " +
                "FROM ProductVariant pv " +
                "WHERE pv.stock <= :threshold AND pv.deletedAt IS NULL AND pv.product.deletedAt IS NULL " +
                "ORDER BY pv.stock ASC",
                Object[].class
        );
        lowStockQuery.setParameter("threshold", threshold);
        if (limit != null) {
            lowStockQuery.setMaxResults(limit);
        }
        List<Object[]> lowStockRows = lowStockQuery.getResultList();

        List<LowStockProductDTO> lowStockProducts = new ArrayList<>();
        for (Object[] row : lowStockRows) {
            Long productId = (Long) row[0];
            Long variantId = (Long) row[1];
            String productName = (String) row[2];
            String color = (String) row[3];
            Integer ram = (Integer) row[4];
            Integer rom = (Integer) row[5];
            Integer stock = (Integer) row[6];
            String image = (String) row[7];
            lowStockProducts.add(new LowStockProductDTO(productId, variantId, productName, color, ram, rom, stock, image));
        }
        return lowStockProducts;
    }

    public List<java.util.Map<String, Object>> getCancelledReturnedPreview(LocalDate from, LocalDate to) {
        LocalDateTime fromDT = from.atStartOfDay();
        LocalDateTime toDT = to.atTime(23, 59, 59);
        TypedQuery<Object[]> query = entityManager.createQuery(
                "SELECT o.orderCode, o.createdAt, o.fullName, o.orderStatus, " +
                "CASE WHEN o.orderStatus = 'CANCELLED' THEN o.cancelReason ELSE o.returnReason END, o.total " +
                "FROM Order o " +
                "WHERE o.orderStatus IN ('CANCELLED', 'RETURNED') AND o.createdAt BETWEEN :from AND :to " +
                "ORDER BY o.createdAt DESC",
                Object[].class
        );
        query.setParameter("from", fromDT);
        query.setParameter("to", toDT);
        query.setMaxResults(5);
        List<Object[]> rows = query.getResultList();
        List<java.util.Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("orderCode", row[0]);
            map.put("createdAt", row[1]);
            map.put("fullName", row[2]);
            map.put("orderStatus", row[3]);
            map.put("reason", row[4]);
            map.put("total", row[5]);
            result.add(map);
        }
        return result;
    }
}
