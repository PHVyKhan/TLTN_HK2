package vn.edu.hcmuaf.fit.phone_store_backend.controller.user;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;
import vn.edu.hcmuaf.fit.phone_store_backend.config.UserDetailsImpl;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.LoginRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.RegisterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.response.LoginResponse;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.service.AuthService;
import vn.edu.hcmuaf.fit.phone_store_backend.service.RateLimitService;
import vn.edu.hcmuaf.fit.phone_store_backend.util.ClientIpUtils;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;

@Controller
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final RateLimitService rateLimitService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        authService.register(request);
        return ResponseEntity.ok("Check email to activate account");
    }

    @GetMapping("/activate")
    public String activate(@RequestParam String token) {
        authService.activateAccount(token);
        return "redirect:http://localhost:5173/login?activated=true";
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request, HttpServletRequest req, HttpServletResponse response) {
        String ip = ClientIpUtils.getClientIp(req);
        if (!rateLimitService.tryConsume("login:" + ip, 5, 60)) {
            return ResponseEntity.status(429).body(Map.of("error", "Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau."));
        }
        LoginResponse loginResponse = authService.login(request);

        String jwt = authService.generateTokenForUser(loginResponse.getEmail());

        Cookie cookie = new Cookie("auth_token", jwt);
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge(86400);
        response.addCookie(cookie);

        return ResponseEntity.ok(loginResponse);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletResponse response) {

        Cookie cookie = new Cookie("auth_token", "");
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge(0);
        response.addCookie(cookie);
        return ResponseEntity.ok(Map.of("message", "Đăng xuất thành công"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = (userDetails != null) ? userDetails.getUser() : null;
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Chưa đăng nhập"));
        }
        return ResponseEntity.ok(Map.of(
                "email", user.getEmail(),
                "role", user.getRole() != null ? user.getRole().getName() : "USER",
                "fullName", user.getFullName() != null ? user.getFullName() : "",
                "id", user.getId()
        ));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestParam String email, HttpServletRequest req) {
        String ip = ClientIpUtils.getClientIp(req);
        if (!rateLimitService.tryConsume("forgot_pwd:" + ip, 3, 60)) {
            return ResponseEntity.status(429).body("Quá nhiều yêu cầu cấp lại mật khẩu. Vui lòng thử lại sau.");
        }
        authService.forgotPassword(email);
        return ResponseEntity.ok("Email đặt lại mật khẩu đã được gửi");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestParam String token,
            @RequestParam String password) {

        authService.resetPassword(token, password);
        return ResponseEntity.ok("Đổi mật khẩu thành công");
    }
}
