package com.foodexploria.restaurant;

import java.util.Locale;
import java.util.Map;

import com.foodexploria.auth.AuthService;
import com.foodexploria.common.ConflictException;
import com.foodexploria.common.NotFoundException;
import com.foodexploria.restaurant.RestaurantDtos.RestaurantRequest;
import com.foodexploria.restaurant.RestaurantDtos.RestaurantResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RestaurantService {

    static final String NO_RESTAURANT = "Add your restaurant under My Restaurant first.";

    private final RestaurantRepository restaurants;
    private final AuthService authService;

    public RestaurantService(RestaurantRepository restaurants, AuthService authService) {
        this.restaurants = restaurants;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public RestaurantResponse mine(Long managerId) {
        return restaurants.findByOwnerId(managerId).map(RestaurantResponse::from)
                .orElseThrow(() -> new NotFoundException("You have not added a restaurant yet."));
    }

    @Transactional
    public RestaurantResponse create(Long managerId, RestaurantRequest request) {
        if (restaurants.existsByOwnerId(managerId)) {
            throw new ConflictException("You already have a restaurant.", Map.of());
        }
        Restaurant restaurant = new Restaurant(authService.require(managerId), request.name().trim(),
                request.email().trim().toLowerCase(Locale.ROOT), request.phone().trim(), request.address().trim());
        return RestaurantResponse.from(restaurants.save(restaurant));
    }

    /** The manager's restaurant, or a 409 telling them to add one first. */
    @Transactional(readOnly = true)
    public Restaurant requireOwned(Long managerId) {
        return restaurants.findByOwnerId(managerId)
                .orElseThrow(() -> new ConflictException(NO_RESTAURANT, Map.of()));
    }
}
