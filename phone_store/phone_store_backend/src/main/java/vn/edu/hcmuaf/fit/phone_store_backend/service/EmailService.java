package vn.edu.hcmuaf.fit.phone_store_backend.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String from;

    public void sendHtmlMail(String to, String subject, String htmlContent) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper =
                    new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);

            mailSender.send(message);

        } catch (Exception e) {
            throw new RuntimeException("Không gửi được email");
        }
    }

    public void sendActivationEmail(String to, String token) {

        String link = "http://localhost:8080/api/auth/activate?token=" + token;

        String html = """
        <html>
        <body style="font-family:Arial;background:#f4f6f8;padding:20px;">
          <div style="max-width:600px;margin:auto;background:white;padding:30px;border-radius:10px;">
            <h2 style="color:#1976d2;">Kích hoạt tài khoản Phone Store</h2>
            <p>Chào bạn,</p>
            <p>Vui lòng nhấn nút bên dưới để kích hoạt tài khoản:</p>
            <a href="%s"
               style="display:inline-block;padding:12px 20px;background:#1976d2;
                      color:white;text-decoration:none;border-radius:6px;">
               Kích hoạt tài khoản
            </a>
            <p style="margin-top:20px;font-size:12px;color:gray;">
               Link có hiệu lực trong 15 phút.
            </p>
          </div>
        </body>
        </html>
        """.formatted(link);

        sendHtmlMail(to, "Kích hoạt tài khoản Phone Store", html);
    }
}