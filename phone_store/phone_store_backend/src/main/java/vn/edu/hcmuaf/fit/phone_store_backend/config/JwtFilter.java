package vn.edu.hcmuaf.fit.phone_store_backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.service.JwtService;

import java.io.IOException;
import java.util.Date;

@Component
@RequiredArgsConstructor
public class JwtFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(JwtFilter.class);

    private final JwtService jwtService;
    private final UserRepository userRepo;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain)
            throws ServletException, IOException {

        String path = request.getServletPath();

        if (path.startsWith("/api/auth/login") || path.startsWith("/api/auth/register") || path.startsWith("/oauth2") || path.startsWith("/login")) {
            chain.doFilter(request, response);
            return;
        }

        String token = extractTokenFromCookie(request);

        if (token == null) {
            String header = request.getHeader("Authorization");
            if (header != null && header.startsWith("Bearer ")) {
                token = header.substring(7);
            }
        }

        if (token != null) {
            try {
                String email = jwtService.extractEmail(token);

                if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {

                    User user = userRepo.findByEmail(email).orElse(null);

                    if (user != null && user.isEnabled()) {

                        Date issuedAt = jwtService.extractIssuedAt(token);
                        if (user.getRoleChangedAt() != null && issuedAt != null) {
                            java.time.Instant tokenIssuedInstant = issuedAt.toInstant();
                            java.time.Instant roleChangedInstant = user.getRoleChangedAt()
                                    .atZone(java.time.ZoneId.systemDefault()).toInstant();
                            if (tokenIssuedInstant.isBefore(roleChangedInstant)) {
                                SecurityContextHolder.clearContext();
                                logger.warn("Token của user {} đã hết hiệu lực do role bị thay đổi", email);
                                chain.doFilter(request, response);
                                return;
                            }
                        }

                        UserDetailsImpl userDetails = new UserDetailsImpl(user);

                        UsernamePasswordAuthenticationToken auth =
                                new UsernamePasswordAuthenticationToken(
                                        userDetails,
                                        null,
                                        userDetails.getAuthorities()
                                );

                        SecurityContextHolder.getContext().setAuthentication(auth);

                    } else if (user != null && !user.isEnabled()) {
                        SecurityContextHolder.clearContext();
                        logger.warn("User {} chưa kích hoạt, token bị từ chối", email);
                    }
                }
            } catch (Exception e) {
                logger.error("JWT processing error: {}", e.getMessage());
                SecurityContextHolder.clearContext();
            }
        }

        chain.doFilter(request, response);
    }

    private String extractTokenFromCookie(HttpServletRequest request) {
        if (request.getCookies() == null) return null;
        for (Cookie cookie : request.getCookies()) {
            if ("auth_token".equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}