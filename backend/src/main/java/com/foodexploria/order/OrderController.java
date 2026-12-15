package com.foodexploria.order;

import java.util.Map;
import java.util.UUID;

import com.foodexploria.auth.AppUserDetails;
import com.foodexploria.common.BadRequestException;
import com.foodexploria.order.OrderDtos.CheckoutRequest;
import com.foodexploria.order.OrderDtos.CheckoutResponse;
import com.foodexploria.order.OrderDtos.OrderResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Orders", description = "Customer checkout")
public class OrderController {

    private final CheckoutService service;

    public OrderController(CheckoutService service) {
        this.service = service;
    }

    @PostMapping("/checkout")
    @Operation(summary = "Place the cart as one order per restaurant",
            description = "Send a fresh UUID in Idempotency-Key for each checkout; repeating it returns the same orders.")
    public ResponseEntity<CheckoutResponse> checkout(@AuthenticationPrincipal AppUserDetails customer,
            @RequestHeader(name = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody CheckoutRequest request) {
        UUID key = parseKey(idempotencyKey);
        CheckoutResponse previous = service.existing(customer.id(), key);
        if (previous != null) {
            return ResponseEntity.ok(previous);
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(service.checkout(customer.id(), key, request));
        } catch (DataIntegrityViolationException e) {
            // Two identical submissions raced; the other one won, so return what it placed.
            CheckoutResponse winner = service.existing(customer.id(), key);
            if (winner == null) {
                throw e;
            }
            return ResponseEntity.ok(winner);
        }
    }

    @GetMapping("/{orderNumber}")
    @Operation(summary = "One of the signed-in customer's orders")
    public OrderResponse find(@AuthenticationPrincipal AppUserDetails customer, @PathVariable String orderNumber) {
        return service.find(customer.id(), orderNumber);
    }

    private static UUID parseKey(String value) {
        try {
            if (value != null) {
                return UUID.fromString(value.trim());
            }
        } catch (IllegalArgumentException ignored) {
            // fall through
        }
        throw new BadRequestException("Send a UUID in the Idempotency-Key header.",
                Map.of("idempotencyKey", "Send a UUID in the Idempotency-Key header."));
    }
}
