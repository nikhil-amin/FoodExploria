package com.foodexploria.order;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.foodexploria.auth.AuthService;
import com.foodexploria.auth.User;
import com.foodexploria.common.BadRequestException;
import com.foodexploria.common.NotFoundException;
import com.foodexploria.menu.MenuItem;
import com.foodexploria.menu.MenuItemRepository;
import com.foodexploria.order.OrderDtos.CartLine;
import com.foodexploria.order.OrderDtos.CheckoutRequest;
import com.foodexploria.order.OrderDtos.CheckoutResponse;
import com.foodexploria.order.OrderDtos.ManagerOrderResponse;
import com.foodexploria.order.OrderDtos.OrderResponse;
import com.foodexploria.restaurant.Restaurant;
import com.foodexploria.restaurant.RestaurantService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckoutService {

    private final OrderRepository orders;
    private final MenuItemRepository menuItems;
    private final AuthService authService;
    private final RestaurantService restaurants;
    private final OrderNumberGenerator numbers;

    public CheckoutService(OrderRepository orders, MenuItemRepository menuItems, AuthService authService,
            RestaurantService restaurants, OrderNumberGenerator numbers) {
        this.orders = orders;
        this.menuItems = menuItems;
        this.authService = authService;
        this.restaurants = restaurants;
        this.numbers = numbers;
    }

    /** Orders already placed with this checkout key, so a repeated submission returns the same result. */
    @Transactional(readOnly = true)
    public CheckoutResponse existing(Long customerId, UUID checkoutKey) {
        List<CustomerOrder> found = orders.findByCheckout(customerId, checkoutKey);
        return found.isEmpty() ? null : CheckoutResponse.of(found);
    }

    /**
     * Places the cart: prices come from the database, lines for the same dish are merged, and one order is
     * created per restaurant.
     */
    @Transactional
    public CheckoutResponse checkout(Long customerId, UUID checkoutKey, CheckoutRequest request) {
        Map<Long, Integer> quantities = new LinkedHashMap<>();
        for (CartLine line : request.items()) {
            quantities.merge(line.menuItemId(), line.quantity(), Integer::sum);
        }
        if (quantities.values().stream().anyMatch(q -> q > OrderDtos.MAX_QUANTITY)) {
            throw new BadRequestException("You can order at most 25 of each dish.",
                    Map.of("items", "You can order at most 25 of each dish."));
        }
        Map<Long, MenuItem> dishes = menuItems.findAllByIdWithRestaurant(quantities.keySet()).stream()
                .collect(Collectors.toMap(MenuItem::getId, Function.identity()));
        if (dishes.size() != quantities.size()) {
            String message = "Some dishes in your cart are no longer available. Please review your cart.";
            throw new BadRequestException(message, Map.of("items", message));
        }

        Map<Long, List<MenuItem>> byRestaurant = new TreeMap<>();
        for (Long id : quantities.keySet()) {
            MenuItem dish = dishes.get(id);
            byRestaurant.computeIfAbsent(dish.getRestaurant().getId(), k -> new ArrayList<>()).add(dish);
        }

        User customer = authService.require(customerId);
        String address = request.deliveryAddress().trim();
        List<CustomerOrder> placed = new ArrayList<>();
        for (List<MenuItem> group : byRestaurant.values()) {
            Restaurant restaurant = group.getFirst().getRestaurant();
            CustomerOrder order = new CustomerOrder(uniqueNumber(), customer, restaurant, request.paymentMethod(),
                    address, checkoutKey);
            group.sort(Comparator.comparing(MenuItem::getId));
            for (MenuItem dish : group) {
                order.addItem(new OrderItem(dish.getId(), dish.getName(), dish.getPrice(), quantities.get(dish.getId())));
            }
            placed.add(orders.save(order));
        }
        orders.flush();
        return CheckoutResponse.of(placed);
    }

    @Transactional(readOnly = true)
    public OrderResponse find(Long customerId, String orderNumber) {
        return orders.findOwned(orderNumber, customerId).map(OrderResponse::from)
                .orElseThrow(() -> new NotFoundException("Order not found."));
    }

    @Transactional(readOnly = true)
    public List<ManagerOrderResponse> forManager(Long managerId) {
        Restaurant restaurant = restaurants.requireOwned(managerId);
        return orders.findForRestaurant(restaurant.getId()).stream().map(ManagerOrderResponse::from).toList();
    }

    private String uniqueNumber() {
        String number;
        do {
            number = numbers.next();
        } while (orders.existsByOrderNumber(number));
        return number;
    }
}
