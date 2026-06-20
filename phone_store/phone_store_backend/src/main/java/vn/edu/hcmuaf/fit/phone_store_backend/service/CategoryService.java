package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.CategoryDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Category;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.CategoryRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CategoryService {
    private final CategoryRepository categoryRepository;

    public List<CategoryDTO> getAllCategories() {

        return categoryRepository.findByDeletedFalse().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public CategoryDTO createCategory(String name) {
        Category c = new Category();
        c.setName(name);
        Category saved = categoryRepository.save(c);
        return convertToDTO(saved);
    }

    @Transactional
    public CategoryDTO updateCategory(Long id, String name) {
        Category c = categoryRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Danh muc khong ton tai"));
        c.setName(name);
        return convertToDTO(categoryRepository.save(c));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category c = categoryRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Danh muc khong ton tai"));
        c.setDeleted(true);
        c.setDeletedAt(LocalDateTime.now());
        categoryRepository.save(c);
    }

    private CategoryDTO convertToDTO(Category category) {
        CategoryDTO dto = new CategoryDTO();
        dto.setId(category.getId());
        dto.setName(category.getName());
        return dto;
    }
}
