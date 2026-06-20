package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import vn.edu.hcmuaf.fit.phone_store_backend.dto.CartItemDTO;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.Order;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.OrderItem;
import vn.edu.hcmuaf.fit.phone_store_backend.entity.ProductVariant;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderItemRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.OrderRepository;
import vn.edu.hcmuaf.fit.phone_store_backend.repository.ProductVariantRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CartService {

    private final RedisTemplate<String, String> redisTemplate;
    private final ObjectMapper objectMapper;
    private final ProductVariantRepository variantRepo;
    private final OrderItemRepository orderItemRepo;
    private final OrderRepository orderRepo;

    private String getKey(Long userId) {
        return "cart:" + userId;
    }

    private void saveCart(Long userId, List<CartItemDTO> cart) {
        try {
            String json = objectMapper.writeValueAsString(cart);
            redisTemplate.opsForValue().set(getKey(userId), json);
        } catch (Exception e) {
            throw new RuntimeException("Lỗi lưu cart");
        }
    }

    public List<CartItemDTO> getCart(Long userId) {

        String json = redisTemplate.opsForValue().get(getKey(userId));

        List<CartItemDTO> cart;

        if (json == null) {
            cart = new ArrayList<>();
        } else {
            try {
                cart = objectMapper.readValue(json, new TypeReference<List<CartItemDTO>>() {});
            } catch (Exception e) {
                cart = new ArrayList<>();
            }
        }

        for (CartItemDTO item : cart) {
            ProductVariant v = variantRepo.findById(item.getVariantId()).orElse(null);

            if (v != null) {
                item.setPrice(v.getPrice());
                item.setStock(v.getStock());

                String image = (v.getImage() != null && !v.getImage().isEmpty())
                        ? v.getImage()
                        : v.getProduct().getImage();

                item.setImage(image);

                item.setRam(v.getRam());
                item.setRom(v.getRom());
                item.setColor(v.getColor());
                item.setName(v.getProduct().getName());

                if (v.getProduct() != null) {
                    item.setProductId(v.getProduct().getId());
                    if (v.getProduct().getBrand() != null) {
                        item.setBrandId(v.getProduct().getBrand().getId());
                    }
                    if (v.getProduct().getCategory() != null) {
                        item.setCategoryId(v.getProduct().getCategory().getId());
                    }
                }
            }
        }

        saveCart(userId, cart);
        return cart;
    }

    @Transactional
    public void addToCart(Long userId, CartItemDTO item) {

        ProductVariant v = variantRepo.findById(item.getVariantId())
                .orElseThrow(() -> new RuntimeException("Không tồn tại"));

        if (v.getStock() <= 0) throw new RuntimeException("Hết hàng");

        List<CartItemDTO> cart = getCart(userId);

        Optional<CartItemDTO> exist = cart.stream()
                .filter(i -> i.getVariantId().equals(item.getVariantId()))
                .findFirst();

        int newQty = item.getQuantity();

        if (exist.isPresent()) {
            newQty += exist.get().getQuantity();
        }

        if (newQty > v.getStock()) {
            throw new RuntimeException("Chỉ còn " + v.getStock());
        }

        if (exist.isPresent()) {
            exist.get().setQuantity(newQty);
        } else {
            item.setQuantity(newQty);
            cart.add(item);
        }
        saveCart(userId, cart);
    }

    @Transactional
    public void updateQuantity(Long userId, Long variantId, int quantity) {

        ProductVariant v = variantRepo.findById(variantId)
                .orElseThrow(() -> new RuntimeException("Không tồn tại"));

        if (quantity > v.getStock()) {
            throw new RuntimeException("Chỉ còn " + v.getStock());
        }

        List<CartItemDTO> cart = getCart(userId);

        cart.forEach(i -> {
            if (i.getVariantId().equals(variantId)) {
                i.setQuantity(quantity);
            }
        });

        saveCart(userId, cart);
    }

    @Transactional
    public void removeItem(Long userId, Long variantId) {
        List<CartItemDTO> cart = getCart(userId);
        cart.removeIf(i -> i.getVariantId().equals(variantId));
        saveCart(userId, cart);
    }

    @Transactional
    public void mergeCart(Long userId, List<CartItemDTO> items) {
        List<CartItemDTO> cart = getCart(userId);

        for (CartItemDTO item : items) {
            Optional<CartItemDTO> exist = cart.stream()
                    .filter(i -> i.getVariantId().equals(item.getVariantId()))
                    .findFirst();

            if (exist.isPresent()) {
                exist.get().setQuantity(exist.get().getQuantity() + item.getQuantity());
            } else {
                cart.add(item);
            }
        }

        saveCart(userId, cart);
    }

    @Transactional
    public List<CartItemDTO> syncCart(Long userId) {
        List<CartItemDTO> cart = getCart(userId);

        cart.forEach(item -> {
            ProductVariant v = variantRepo.findById(item.getVariantId()).orElse(null);

            if (v == null || v.getStock() == 0) {
                item.setQuantity(0);
            } else if (item.getQuantity() > v.getStock()) {
                item.setQuantity(v.getStock());
            }
        });

        saveCart(userId, cart);
        return cart;
    }

    @Transactional
    public void clearCartAfterCheckout(Long userId, String orderCode) {

        Order order = orderRepo.findByOrderCode(orderCode)
                .orElseThrow(() -> new RuntimeException("Order không tồn tại"));

        List<OrderItem> orderItems = orderItemRepo.findByOrderId(order.getId());

        List<CartItemDTO> cart = getCart(userId);

        cart.removeIf(cartItem ->
                orderItems.stream().anyMatch(orderItem ->
                        orderItem.getVariantId().equals(cartItem.getVariantId())
                )
        );

        saveCart(userId, cart);
    }
}