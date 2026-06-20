package vn.edu.hcmuaf.fit.phone_store_backend.service.admin;

import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.TopProductDTO;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import org.springframework.transaction.annotation.Transactional;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ReportService {
    private final EntityManager entityManager;

    public byte[] exportRevenueReport(LocalDate from, LocalDate to, String paymentMethod) throws Exception {
        LocalDateTime fromDateTime = from.atStartOfDay();
        LocalDateTime toDateTime = to.atTime(23, 59, 59);

        StringBuilder sb = new StringBuilder("SELECT FUNCTION('DATE', o.createdAt), COUNT(o), SUM(o.total) FROM Order o ");
        sb.append("WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to ");
        if (paymentMethod != null && !paymentMethod.isEmpty() && !paymentMethod.equals("ALL")) {
            sb.append("AND o.paymentMethod = :paymentMethod ");
        }
        sb.append("GROUP BY FUNCTION('DATE', o.createdAt) ORDER BY FUNCTION('DATE', o.createdAt)");

        TypedQuery<Object[]> query = entityManager.createQuery(sb.toString(), Object[].class);
        query.setParameter("from", fromDateTime);
        query.setParameter("to", toDateTime);
        if (paymentMethod != null && !paymentMethod.isEmpty() && !paymentMethod.equals("ALL")) {
            query.setParameter("paymentMethod", paymentMethod);
        }
        List<Object[]> data = query.getResultList();

        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Doanh thu");
        Row header = sheet.createRow(0);
        header.createCell(0).setCellValue("Ngày");
        header.createCell(1).setCellValue("Số đơn");
        header.createCell(2).setCellValue("Doanh thu");

        int rowNum = 1;
        for (Object[] row : data) {
            Row excelRow = sheet.createRow(rowNum++);
            excelRow.createCell(0).setCellValue(row[0].toString());
            excelRow.createCell(1).setCellValue(((Number) row[1]).longValue());
            excelRow.createCell(2).setCellValue(((Number) row[2]).doubleValue());
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        workbook.write(baos);
        workbook.close();
        return baos.toByteArray();
    }

    public byte[] exportTopProductsReport(LocalDate from, LocalDate to, String brandName) throws Exception {
        LocalDateTime fromDateTime = from.atStartOfDay();
        LocalDateTime toDateTime = to.atTime(23, 59, 59);

        StringBuilder sb = new StringBuilder("SELECT p.id, p.name, SUM(oi.quantity), SUM(oi.price * oi.quantity) ");
        sb.append("FROM OrderItem oi JOIN oi.order o JOIN Product p ON oi.productId = p.id ");
        sb.append("WHERE o.orderStatus = 'DELIVERED' AND o.createdAt BETWEEN :from AND :to ");
        if (brandName != null && !brandName.isEmpty() && !brandName.equals("ALL")) {
            sb.append("AND p.brand.name = :brandName ");
        }
        sb.append("GROUP BY p.id, p.name ORDER BY SUM(oi.quantity) DESC");

        TypedQuery<Object[]> query = entityManager.createQuery(sb.toString(), Object[].class);
        query.setParameter("from", fromDateTime);
        query.setParameter("to", toDateTime);
        if (brandName != null && !brandName.isEmpty() && !brandName.equals("ALL")) {
            query.setParameter("brandName", brandName);
        }
        List<Object[]> resultList = query.getResultList();

        List<TopProductDTO> topProducts = new ArrayList<>();
        for (Object[] row : resultList) {
            Long productId = (Long) row[0];
            String productName = (String) row[1];
            Long quantitySold = ((Number) row[2]).longValue();
            Double revenue = ((Number) row[3]).doubleValue();
            topProducts.add(new TopProductDTO(productId, productName, quantitySold, revenue, null));
        }

        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Top sản phẩm bán chạy");
        Row header = sheet.createRow(0);
        header.createCell(0).setCellValue("ID sản phẩm");
        header.createCell(1).setCellValue("Tên sản phẩm");
        header.createCell(2).setCellValue("Số lượng bán");
        header.createCell(3).setCellValue("Doanh thu");

        int rowNum = 1;
        for (TopProductDTO p : topProducts) {
            Row excelRow = sheet.createRow(rowNum++);
            excelRow.createCell(0).setCellValue(p.getProductId());
            excelRow.createCell(1).setCellValue(p.getProductName());
            excelRow.createCell(2).setCellValue(p.getQuantitySold());
            excelRow.createCell(3).setCellValue(p.getRevenue());
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        workbook.write(baos);
        workbook.close();
        return baos.toByteArray();
    }

    public byte[] exportLowStockReport(Integer threshold) throws Exception {
        if (threshold == null) threshold = 5;
        TypedQuery<Object[]> query = entityManager.createQuery(
                "SELECT pv.product.id, pv.id, pv.product.name, pv.color, pv.ram, pv.rom, pv.stock " +
                "FROM ProductVariant pv " +
                "WHERE pv.stock <= :threshold AND pv.deletedAt IS NULL AND pv.product.deletedAt IS NULL " +
                "ORDER BY pv.stock ASC",
                Object[].class
        );
        query.setParameter("threshold", threshold);
        List<Object[]> rows = query.getResultList();

        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Tồn kho thấp");
        Row header = sheet.createRow(0);
        header.createCell(0).setCellValue("ID SP");
        header.createCell(1).setCellValue("ID Phiên bản");
        header.createCell(2).setCellValue("Tên sản phẩm");
        header.createCell(3).setCellValue("Phiên bản (Màu / RAM / ROM)");
        header.createCell(4).setCellValue("Số lượng tồn");

        int rowNum = 1;
        for (Object[] row : rows) {
            Row excelRow = sheet.createRow(rowNum++);
            excelRow.createCell(0).setCellValue(((Number) row[0]).longValue());
            excelRow.createCell(1).setCellValue(((Number) row[1]).longValue());
            excelRow.createCell(2).setCellValue((String) row[2]);
            String color = (String) row[3];
            Integer ram = (Integer) row[4];
            Integer rom = (Integer) row[5];
            String variant = (color != null ? color : "") + 
                             (ram != null ? (" / " + ram + "GB") : "") + 
                             (rom != null ? (" / " + rom + "GB") : "");
            excelRow.createCell(3).setCellValue(variant);
            excelRow.createCell(4).setCellValue(((Number) row[6]).intValue());
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        workbook.write(baos);
        workbook.close();
        return baos.toByteArray();
    }

    public byte[] exportCancelledReturnedReport(LocalDate from, LocalDate to) throws Exception {
        LocalDateTime fromDateTime = from.atStartOfDay();
        LocalDateTime toDateTime = to.atTime(23, 59, 59);

        TypedQuery<Object[]> query = entityManager.createQuery(
                "SELECT o.orderCode, o.createdAt, o.fullName, o.orderStatus, " +
                "CASE WHEN o.orderStatus = 'CANCELLED' THEN o.cancelReason ELSE o.returnReason END, " +
                "o.total " +
                "FROM Order o " +
                "WHERE o.orderStatus IN ('CANCELLED', 'RETURNED') AND o.createdAt BETWEEN :from AND :to " +
                "ORDER BY o.createdAt DESC",
                Object[].class
        );
        query.setParameter("from", fromDateTime);
        query.setParameter("to", toDateTime);
        List<Object[]> rows = query.getResultList();

        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Đơn Hủy - Hoàn Trả");
        Row header = sheet.createRow(0);
        header.createCell(0).setCellValue("Mã ĐH");
        header.createCell(1).setCellValue("Ngày tạo");
        header.createCell(2).setCellValue("Khách hàng");
        header.createCell(3).setCellValue("Trạng thái");
        header.createCell(4).setCellValue("Lý do");
        header.createCell(5).setCellValue("Tổng tiền");

        int rowNum = 1;
        for (Object[] row : rows) {
            Row excelRow = sheet.createRow(rowNum++);
            excelRow.createCell(0).setCellValue((String) row[0]);
            excelRow.createCell(1).setCellValue(row[1].toString());
            excelRow.createCell(2).setCellValue((String) row[2]);
            excelRow.createCell(3).setCellValue("CANCELLED".equals(row[3]) ? "Đã hủy" : "Hoàn trả");
            excelRow.createCell(4).setCellValue((String) row[4]);
            excelRow.createCell(5).setCellValue(((Number) row[5]).doubleValue());
        }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        workbook.write(baos);
        workbook.close();
        return baos.toByteArray();
    }
}
