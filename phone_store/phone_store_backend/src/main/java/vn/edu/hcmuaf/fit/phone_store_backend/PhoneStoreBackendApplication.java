package vn.edu.hcmuaf.fit.phone_store_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@org.springframework.scheduling.annotation.EnableScheduling
public class PhoneStoreBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(PhoneStoreBackendApplication.class, args);
    }

}
