package com.example.inventory.exception;

import java.util.Map;
import org.springframework.http.HttpStatus;

/** One exception type for expected API failures. The handler turns it into {"message", "fields"} JSON. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;
    private final Map<String, String> fields;

    public ApiException(HttpStatus status, String message, Map<String, String> fields) {
        super(message);
        this.status = status;
        this.fields = fields == null ? Map.of() : fields;
    }

    public HttpStatus getStatus() { return status; }
    public Map<String, String> getFields() { return fields; }

    public static ApiException badRequest(String message, Map<String, String> fields) { return new ApiException(HttpStatus.BAD_REQUEST, message, fields); }
    public static ApiException invalid(String field, String fieldMessage) { return badRequest("Please correct the highlighted fields.", Map.of(field, fieldMessage)); }
    public static ApiException unauthorized(String message) { return new ApiException(HttpStatus.UNAUTHORIZED, message, null); }
    public static ApiException notFound(String message) { return new ApiException(HttpStatus.NOT_FOUND, message, null); }
    public static ApiException conflict(String message) { return new ApiException(HttpStatus.CONFLICT, message, null); }
    public static ApiException conflict(String message, Map<String, String> fields) { return new ApiException(HttpStatus.CONFLICT, message, fields); }
}
