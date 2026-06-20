package vn.edu.hcmuaf.fit.phone_store_backend.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class KafkaConfig {

    @Bean
    public NewTopic userProductViewsTopic() {
        return TopicBuilder.name("user-product-views")
                .partitions(1)
                .replicas(1)
                .build();
    }
}
