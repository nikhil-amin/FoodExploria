package com.foodexploria.order;

import java.util.List;

import com.foodexploria.auth.AppUserDetails;
import com.foodexploria.order.OrderDtos.ManagerOrderResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Manager: orders")
public class ManagerOrderController {

    private final CheckoutService service;

    public ManagerOrderController(CheckoutService service) {
        this.service = service;
    }

    @GetMapping("/api/manager/orders")
    @Operation(summary = "Orders for the manager's restaurant, newest first")
    public List<ManagerOrderResponse> orders(@AuthenticationPrincipal AppUserDetails manager) {
        return service.forManager(manager.id());
    }
}
