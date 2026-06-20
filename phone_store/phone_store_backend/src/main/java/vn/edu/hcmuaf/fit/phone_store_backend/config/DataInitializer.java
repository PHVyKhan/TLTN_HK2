package vn.edu.hcmuaf.fit.phone_store_backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.PromotionalSetting;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.PromotionalSettingRepository;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements ApplicationRunner {
    private final PromotionalSettingRepository promotionalSettingRepository;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        initializePromotionalSettings();
    }

    private void initializePromotionalSettings() {

        if (promotionalSettingRepository.findActivePromotions().isEmpty()) {
            PromotionalSetting defaultSetting = new PromotionalSetting();
            defaultSetting.setDiscountPercent(10.0);
            defaultSetting.setIsActive(true);
            defaultSetting.setDescription("Default promotional discount - 10% off all products");
            defaultSetting.setUpdatedAt(LocalDateTime.now());
            defaultSetting.setUpdatedBy(null);

            promotionalSettingRepository.save(defaultSetting);
            log.info("Initialized default promotional setting: 10% discount");
        } else {
            log.info("Promotional settings already exist");
        }
    }
}
