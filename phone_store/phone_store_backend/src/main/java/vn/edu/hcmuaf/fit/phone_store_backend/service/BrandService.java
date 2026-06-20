package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.BrandDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Brand;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.BrandRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class BrandService {
    private final BrandRepository brandRepository;

    public List<BrandDTO> getAllBrands() {

        return brandRepository.findByDeletedFalse().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public BrandDTO createBrand(String name, String logo) {
        Brand b = new Brand();
        b.setName(name);
        b.setLogo(logo);
        Brand saved = brandRepository.save(b);
        return convertToDTO(saved);
    }

    @Transactional
    public BrandDTO updateBrand(Long id, String name, String logo) {
        Brand b = brandRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Thuong hieu khong ton tai"));
        b.setName(name);
        b.setLogo(logo);
        return convertToDTO(brandRepository.save(b));
    }

    @Transactional
    public void deleteBrand(Long id) {
        Brand b = brandRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Thuong hieu khong ton tai"));
        b.setDeleted(true);
        b.setDeletedAt(LocalDateTime.now());
        brandRepository.save(b);
    }

    private BrandDTO convertToDTO(Brand brand) {
        BrandDTO dto = new BrandDTO();
        dto.setId(brand.getId());
        dto.setName(brand.getName());
        dto.setLogo(normalizeImagePath(brand.getLogo()));
        return dto;
    }

    private String normalizeImagePath(String path) {
        if (path == null) return null;
        path = path.replace("\\", "/");
        if (path.contains("src/assets")) {
            path = path.replace("src/assets", "/images");
        }
        if (!path.startsWith("/images") && !path.startsWith("/uploads") && !path.startsWith("http")) {
            path = "/images/" + path;
        }
        return path;
    }
}