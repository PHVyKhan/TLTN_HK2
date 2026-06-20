package vn.edu.hcmuaf.fit.phone_store_backend.ai;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VectorDocument {
    private String id;
    private String text;
    private double[] vector;
    private Map<String, Object> metadata;
}
