package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.LoginRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.response.LoginResponse;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.request.RegisterRequest;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.PasswordResetToken;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Role;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.User;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.VerificationToken;
import vn.edu.hcmuaf.fit.phone_store_backend.exception.BadRequestException;
import vn.edu.hcmuaf.fit.phone_store_backend.exception.NotFoundException;
import vn.edu.hcmuaf.fit.phone_store_backend.exception.UnauthorizedException;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.PasswordResetTokenRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.RoleRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.UserRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.VerificationTokenRepository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final VerificationTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final PasswordResetTokenRepository resetTokenRepo;
    private final RoleRepository roleRepository;

    @Transactional
    public void register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email đã được đăng ký");
        }

        if (userRepository.existsByPhone(request.getPhone())) {
            throw new BadRequestException("Số điện thoại đã được sử dụng");
        }

        if (!isStrongPassword(request.getPassword())) {
            throw new BadRequestException(
                    "Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số"
            );
        }

        if (!request.getPhone().matches("^[0-9]{10}$")) {
            throw new BadRequestException("Số điện thoại phải gồm 10 chữ số");
        }

        Role userRole = roleRepository.findByName("USER")
                .orElseThrow(() -> new RuntimeException("Vai trò USER không tồn tại"));

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setPhone(request.getPhone());
        user.setEnabled(false);
        user.setRole(userRole);

        userRepository.save(user);

        tokenRepository.deleteByUser(user);

        VerificationToken token = new VerificationToken();
        token.setToken(UUID.randomUUID().toString());
        token.setUser(user);
        token.setExpiryTime(LocalDateTime.now().plusMinutes(15));

        tokenRepository.save(token);

        emailService.sendActivationEmail(user.getEmail(), token.getToken());
    }

    @Transactional
    public void activateAccount(String tokenStr) {
        VerificationToken token = tokenRepository.findByToken(tokenStr)
                .orElseThrow(() -> new NotFoundException("Token không hợp lệ"));

        if (token.getExpiryTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Token đã hết hạn");
        }

        User user = token.getUser();
        user.setEnabled(true);
        userRepository.save(user);
        tokenRepository.delete(token);
    }

    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UnauthorizedException("Email hoặc mật khẩu không đúng"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("Email hoặc mật khẩu không đúng");
        }

        if (!user.isEnabled()) {
            throw new UnauthorizedException("Tài khoản chưa được kích hoạt");
        }

        return new LoginResponse(
                user.getEmail(),
                user.getRole().getName(),
                user.getFullName(),
                user.getId()
        );
    }

    public String generateTokenForUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new NotFoundException("Người dùng không tồn tại"));
        return jwtService.generateToken(user);
    }

    @Transactional
    public void forgotPassword(String email) {

        User user = userRepository.findByEmail(email).orElse(null);

        if (user == null) {
            return;
        }

        resetTokenRepo.deleteByUser(user);

        PasswordResetToken token = new PasswordResetToken();
        token.setToken(UUID.randomUUID().toString());
        token.setUser(user);
        token.setExpiryTime(LocalDateTime.now().plusMinutes(15));
        token.setUsed(false);

        resetTokenRepo.save(token);

        String link = "http://localhost:5173/reset-password?token=" + token.getToken();

        String html = """
<html>
<body style="font-family:Arial;background:#f4f6f8;padding:20px;">
  <div style="max-width:600px;margin:auto;background:white;padding:30px;border-radius:10px;">
    <h2 style="color:#d32f2f;">Đặt lại mật khẩu</h2>
    <p>Nhấn nút bên dưới để đặt lại mật khẩu:</p>
    <a href="%s"
       style="display:inline-block;padding:12px 20px;background:#d32f2f;
              color:white;text-decoration:none;border-radius:6px;">
       Đặt lại mật khẩu
    </a>
    <p style="margin-top:20px;font-size:12px;color:gray;">
       Link có hiệu lực trong 15 phút.
    </p>
  </div>
</body>
</html>
""".formatted(link);

        emailService.sendHtmlMail(user.getEmail(), "Đặt lại mật khẩu", html);
    }

    @Transactional
    public void resetPassword(String tokenStr, String newPassword) {

        PasswordResetToken token = resetTokenRepo.findByToken(tokenStr)
                .orElseThrow(() -> new BadRequestException("Token không hợp lệ"));

        if (token.isUsed()) {
            throw new BadRequestException("Token đã được sử dụng");
        }

        if (token.getExpiryTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Token đã hết hạn");
        }

        if (!isStrongPassword(newPassword)) {
            throw new BadRequestException(
                    "Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số"
            );
        }

        User user = token.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        resetTokenRepo.delete(token);
    }

    private boolean isStrongPassword(String password) {
        return password.matches("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$");
    }
}