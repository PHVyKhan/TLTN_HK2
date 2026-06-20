package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.admin.AdminPromotionalSettingDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.PromotionalSettingRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.service.admin.AdminPromotionalService;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/admin/promotional-settings")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPromotionalController {
    private final AdminPromotionalService promotionalService;

    @GetMapping
    public ResponseEntity<Page<AdminPromotionalSettingDTO>> getAllPromotionalSettings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(promotionalService.getAllPromotionalSettings(pageable));
    }

    @GetMapping("/deleted")
    public ResponseEntity<Page<AdminPromotionalSettingDTO>> getDeletedPromotionalSettings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(promotionalService.getDeletedPromotionalSettings(pageable));
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<Void> restorePromotionalSetting(@PathVariable Long id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        promotionalService.restorePromotionalSetting(id, userDetails.getUser());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/active")
    public ResponseEntity<java.util.List<AdminPromotionalSettingDTO>> getActivePromotionalSettings() {
        return ResponseEntity.ok(promotionalService.getActivePromotionalSettings());
    }

    @PostMapping
    public ResponseEntity<AdminPromotionalSettingDTO> createPromotionalSetting(
            @Valid @RequestBody PromotionalSettingRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        AdminPromotionalSettingDTO result = promotionalService.createPromotionalSetting(request, userDetails.getUser());
        return ResponseEntity.ok(result);
    }

    @PutMapping("/{id}")
    public ResponseEntity<AdminPromotionalSettingDTO> updatePromotionalSetting(
            @PathVariable Long id,
            @Valid @RequestBody PromotionalSettingRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        AdminPromotionalSettingDTO result = promotionalService.updatePromotionalSetting(id, request, userDetails.getUser());
        return ResponseEntity.ok(result);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePromotionalSetting(@PathVariable Long id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        promotionalService.deletePromotionalSetting(id, userDetails.getUser());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/activate")
    public ResponseEntity<AdminPromotionalSettingDTO> activatePromotionalSetting(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        AdminPromotionalSettingDTO result = promotionalService.activatePromotionalSetting(id, userDetails.getUser());
        return ResponseEntity.ok(result);
    }
}

