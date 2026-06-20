package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductGalleryImageRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductVariantRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.BrandRepository;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FileCleanupService {

    private final ProductRepository productRepo;
    private final ProductVariantRepository variantRepo;
    private final ProductGalleryImageRepository galleryRepo;
    private final BrandRepository brandRepo;

    private static final String UPLOAD_DIR = "uploads/";

    @Scheduled(cron = "0 0 3 * * *")
    public void cleanupOrphanedFiles() {
        log.info("Bắt đầu dọn dẹp file ảnh không sử dụng...");
        try {
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) return;

            Set<String> usedFiles = new HashSet<>();

            productRepo.findAll().forEach(p -> {
                if (p.getImage() != null) usedFiles.add(extractFilename(p.getImage()));
            });

            variantRepo.findAll().forEach(v -> {
                if (v.getImage() != null) usedFiles.add(extractFilename(v.getImage()));
            });

            galleryRepo.findAll().forEach(g -> {
                if (g.getImageUrl() != null) usedFiles.add(extractFilename(g.getImageUrl()));
            });

            brandRepo.findAll().forEach(b -> {
                if (b.getLogo() != null) usedFiles.add(extractFilename(b.getLogo()));
            });

            File folder = new File(UPLOAD_DIR);
            File[] files = folder.listFiles();
            if (files == null) return;

            int deletedCount = 0;
            long now = System.currentTimeMillis();
            long gracePeriod = 24 * 60 * 60 * 1000;

            for (File file : files) {
                if (file.isFile()) {
                    String filename = file.getName();

                    if (!usedFiles.contains(filename) && (now - file.lastModified() > gracePeriod)) {
                        if (file.delete()) {
                            deletedCount++;
                        }
                    }
                }
            }
            log.info("Dọn dẹp hoàn tất. Đã xóa {} file rác.", deletedCount);
        } catch (Exception e) {
            log.error("Lỗi khi dọn dẹp file: {}", e.getMessage());
        }
    }

    private String extractFilename(String url) {
        if (url == null) return null;
        if (url.startsWith("/uploads/")) {
            return url.substring("/uploads/".length());
        }
        if (url.contains("/")) {
            return url.substring(url.lastIndexOf("/") + 1);
        }
        return url;
    }
}
