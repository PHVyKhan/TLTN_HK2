package vn.edu.hcmuaf.fit.phone_store_backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseMigrationRunner implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) throws Exception {
        try {
            log.info("Checking and fixing NULL versions for Optimistic Locking...");

            int updatedVouchers = jdbcTemplate.update("UPDATE voucher SET version = 0 WHERE version IS NULL");
            if (updatedVouchers > 0) {
                log.info("Fixed {} NULL version(s) in voucher table.", updatedVouchers);
            }

            int updatedVariants = jdbcTemplate.update("UPDATE product_variant SET version = 0 WHERE version IS NULL");
            if (updatedVariants > 0) {
                log.info("Fixed {} NULL version(s) in product_variant table.", updatedVariants);
            }

        } catch (Exception e) {
            log.warn("Could not execute version fix migration. Note: This is expected if tables do not exist yet. Error: {}", e.getMessage());
        }

        try {
            jdbcTemplate.execute(
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS role_changed_at DATETIME NULL"
            );
            log.info("Migration OK: users.role_changed_at column ensured.");
        } catch (Exception e) {
            log.warn("Could not add role_changed_at column (may already exist): {}", e.getMessage());
        }

        try {
            jdbcTemplate.execute(
                "ALTER TABLE user_voucher ADD COLUMN IF NOT EXISTS monthly_usage_count INT DEFAULT 0"
            );
            jdbcTemplate.execute(
                "ALTER TABLE user_voucher ADD COLUMN IF NOT EXISTS usage_month VARCHAR(7) NULL"
            );
            log.info("Migration OK: user_voucher monthly usage columns ensured.");
        } catch (Exception e) {
            log.warn("Could not add user_voucher monthly columns (may already exist): {}", e.getMessage());
        }
    }
}
