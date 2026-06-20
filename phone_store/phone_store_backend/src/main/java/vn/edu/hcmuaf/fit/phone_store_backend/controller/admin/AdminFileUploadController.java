package vn.edu.hcmuaf.fit.phone_store_backend.controller.admin;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('ADMIN', 'WAREHOUSE_MANAGER')")
public class AdminFileUploadController {

    private static final String UPLOAD_DIR = "uploads/";

}
