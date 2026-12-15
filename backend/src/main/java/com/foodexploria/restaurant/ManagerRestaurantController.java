package com.foodexploria.restaurant;

import com.foodexploria.auth.AppUserDetails;
import com.foodexploria.restaurant.RestaurantDtos.RestaurantRequest;
import com.foodexploria.restaurant.RestaurantDtos.RestaurantResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/manager/restaurant")
@Tag(name = "Manager: restaurant")
public class ManagerRestaurantController {

    private final RestaurantService service;

    public ManagerRestaurantController(RestaurantService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "The signed-in manager's restaurant, or 404")
    public RestaurantResponse mine(@AuthenticationPrincipal AppUserDetails manager) {
        return service.mine(manager.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register the manager's one restaurant")
    public RestaurantResponse create(@AuthenticationPrincipal AppUserDetails manager,
            @Valid @RequestBody RestaurantRequest request) {
        return service.create(manager.id(), request);
    }
}
