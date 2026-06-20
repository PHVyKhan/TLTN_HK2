package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class RateLimitService {

    private final RedisTemplate<String, String> redisTemplate;

    public boolean tryConsume(String key, int limit, long timeWindowInSeconds) {
        String redisKey = "rate_limit:" + key;

        Long currentCount = redisTemplate.opsForValue().increment(redisKey);

        if (currentCount == null) {
            return true;
        }

        if (currentCount == 1L) {
            redisTemplate.expire(redisKey, timeWindowInSeconds, TimeUnit.SECONDS);
        }

        return currentCount <= limit;
    }
}
