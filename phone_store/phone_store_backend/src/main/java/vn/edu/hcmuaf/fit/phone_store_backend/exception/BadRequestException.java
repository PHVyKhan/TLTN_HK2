package vn.edu.hcmuaf.fit.phone_store_backend.exception;

public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
