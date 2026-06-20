package vn.edu.hcmuaf.fit.phone_store_backend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GHNService {

    @Value("${ghn.api.url}")
    private String apiUrl;

    @Value("${ghn.token}")
    private String token;

    @Value("${ghn.shop.id}")
    private int shopId;

    private final RestTemplate restTemplate = new RestTemplate();

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getProvinces() {
        HttpHeaders headers = new HttpHeaders();
        headers.set("Token", token);
        HttpEntity<?> entity = new HttpEntity<>(headers);
        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                apiUrl + "/master-data/province",
                HttpMethod.GET,
                entity,
                new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        return (List<Map<String, Object>>) response.getBody().get("data");
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getDistricts(Integer provinceId) {
        HttpHeaders headers = new HttpHeaders();
        headers.set("Token", token);
        HttpEntity<?> entity = new HttpEntity<>(headers);
        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                apiUrl + "/master-data/district?province_id=" + provinceId,
                HttpMethod.GET,
                entity,
                new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        return (List<Map<String, Object>>) response.getBody().get("data");
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getWards(Integer districtId) {
        HttpHeaders headers = new HttpHeaders();
        headers.set("Token", token);
        HttpEntity<?> entity = new HttpEntity<>(headers);
        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                apiUrl + "/master-data/ward?district_id=" + districtId,
                HttpMethod.GET,
                entity,
                new ParameterizedTypeReference<Map<String, Object>>() {}
        );
        return (List<Map<String, Object>>) response.getBody().get("data");
    }

    @SuppressWarnings("unchecked")
    public Double calculateShippingFee(String toDistrictId, String toWardCode, int totalWeight) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("Token", token);
            headers.set("ShopId", String.valueOf(shopId));
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> body = new HashMap<>();
            body.put("from_district_id", 1463);
            body.put("from_ward_code", "21808");
            body.put("service_type_id", 2);
            body.put("to_district_id", Integer.parseInt(toDistrictId));
            body.put("to_ward_code", toWardCode);
            body.put("weight", totalWeight);
            body.put("length", 20);
            body.put("width", 10);
            body.put("height", 5);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    apiUrl + "/v2/shipping-order/fee",
                    HttpMethod.POST,
                    request,
                    new ParameterizedTypeReference<Map<String, Object>>() {}
            );
            Map<String, Object> data = (Map<String, Object>) response.getBody().get("data");
            Number total = (Number) data.get("total");
            System.out.println("BODY gửi GHN: " + body);
            return total.doubleValue();
        } catch (Exception e) {
            e.printStackTrace();

            return 15000.0;
        }
    }

    private final Map<String, String> provinceCache = new HashMap<>();
    private final Map<String, Map<String, String>> districtCache = new HashMap<>();
    private final Map<String, Map<String, String>> wardCache = new HashMap<>();

    public String getProvinceName(String provinceId) {
        if (provinceCache.containsKey(provinceId)) return provinceCache.get(provinceId);
        List<Map<String, Object>> provinces = getProvinces();
        for (Map<String, Object> p : provinces) {
            String id = String.valueOf(p.get("ProvinceID"));
            String name = (String) p.get("ProvinceName");
            provinceCache.put(id, name);
        }
        return provinceCache.get(provinceId);
    }

    public String getDistrictName(String provinceId, String districtId) {
        Map<String, String> districtMap = districtCache.computeIfAbsent(provinceId, k -> new HashMap<>());
        if (districtMap.containsKey(districtId)) return districtMap.get(districtId);
        List<Map<String, Object>> districts = getDistricts(Integer.parseInt(provinceId));
        for (Map<String, Object> d : districts) {
            String id = String.valueOf(d.get("DistrictID"));
            String name = (String) d.get("DistrictName");
            districtMap.put(id, name);
        }
        return districtMap.get(districtId);
    }

    public String getWardName(String districtId, String wardCode) {
        Map<String, String> wardMap = wardCache.computeIfAbsent(districtId, k -> new HashMap<>());
        if (wardMap.containsKey(wardCode)) return wardMap.get(wardCode);
        List<Map<String, Object>> wards = getWards(Integer.parseInt(districtId));
        for (Map<String, Object> w : wards) {
            String code = (String) w.get("WardCode");
            String name = (String) w.get("WardName");
            wardMap.put(code, name);
        }
        return wardMap.get(wardCode);
    }
}
