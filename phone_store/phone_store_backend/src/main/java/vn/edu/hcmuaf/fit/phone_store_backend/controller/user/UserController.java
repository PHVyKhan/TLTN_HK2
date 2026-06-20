package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.UserProfileDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.ChangePasswordRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.UserService;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ResponseEntity<UserProfileDTO> getCurrentUser(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = userDetails.getUser();
        return ResponseEntity.ok(userService.getUserProfile(user.getId()));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateProfile(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                           @RequestBody UserProfileDTO dto) {
        User user = userDetails.getUser();
        userService.updateProfile(user.getId(), dto);
        return ResponseEntity.ok("Cập nhật thành công");
    }

    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(@AuthenticationPrincipal UserDetailsImpl userDetails,
                                            @RequestBody ChangePasswordRequest request) {
        User user = userDetails.getUser();
        userService.changePassword(user.getId(), request);
        return ResponseEntity.ok("Đổi mật khẩu thành công");
    }
}
