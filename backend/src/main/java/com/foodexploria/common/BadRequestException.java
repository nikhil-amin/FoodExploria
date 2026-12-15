package com.foodexploria.common;

import java.util.Map;

/** Thrown for a request that is well-formed but cannot be processed (mapped to 400). */
public class BadRequestException extends RuntimeException {
    private final Map<String, String> fieldErrors;

    public BadRequestException(String message) {
        this(message, Map.of());
    }

    public BadRequestException(String message, Map<String, String> fieldErrors) {
        super(message);
        this.fieldErrors = Map.copyOf(fieldErrors);
    }

    public Map<String, String> fieldErrors() {
        return fieldErrors;
    }
}
