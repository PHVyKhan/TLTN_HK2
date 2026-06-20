package vn.edu.hcmuaf.fit.phone_store_backend.config;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Role;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.RoleRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.service.JwtService;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {

        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");

        Role userRole = roleRepository.findByName("USER")
                .orElseGet(() -> {
                    Role newRole = new Role();
                    newRole.setName("USER");
                    return roleRepository.save(newRole);
                });

        User user = userRepository.findByEmail(email).orElseGet(() -> {
            User newUser = new User();
            newUser.setEmail(email);
            newUser.setFullName(name);
            newUser.setEnabled(true);
            newUser.setRole(userRole);
            newUser.setPassword("");
            return userRepository.save(newUser);
        });

        if (!user.isEnabled()) {
            user.setEnabled(true);
            userRepository.save(user);
        }

        String jwtToken = jwtService.generateToken(user);

        Cookie cookie = new Cookie("auth_token", jwtToken);
        cookie.setHttpOnly(true);
        cookie.setSecure(false);
        cookie.setPath("/");
        cookie.setMaxAge(86400);
        response.addCookie(cookie);

        String encodedEmail = URLEncoder.encode(user.getEmail() != null ? user.getEmail() : "", StandardCharsets.UTF_8);
        String encodedName = URLEncoder.encode(user.getFullName() != null ? user.getFullName() : "User", StandardCharsets.UTF_8);
        String role = user.getRole() != null ? user.getRole().getName() : "USER";

        String frontendRedirectUrl = String.format(
                "http://localhost:5173/oauth2/redirect?email=%s&role=%s&fullName=%s&userId=%d",
                encodedEmail, role, encodedName, user.getId()
        );

        getRedirectStrategy().sendRedirect(request, response, frontendRedirectUrl);
    }
}