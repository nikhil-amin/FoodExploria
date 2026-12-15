package com.foodexploria.common;

import java.util.Map;

/** Thrown when a request conflicts with existing state (mapped to 409). */
public class ConflictException extends RuntimeException {
    private final Map<String, String> fieldErrors;

    public ConflictException(String message) {
        this(message, Map.of());
    }

    public ConflictException(String message, Map<String, String> fieldErrors) {
        super(message);
        this.fieldErrors = Map.copyOf(fieldErrors);
    }

    public Map<String, String> fieldErrors() {
        return fieldErrors;
    }
}
