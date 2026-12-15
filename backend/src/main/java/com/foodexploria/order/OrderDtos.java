package com.foodexploria.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class OrderDtos {

    public static final int MAX_QUANTITY = 25;

    private OrderDtos() {
    }

    /** Only dish ids and quantities are accepted: prices always come from the database. */
    public record CheckoutRequest(
            @NotEmpty(message = "Your cart is empty") @Size(max = 100, message = "Too many dishes in one order")
            List<@Valid @NotNull CartLine> items,
            @NotNull(message = "Choose how you want to pay") PaymentMethod paymentMethod,
            @NotBlank(message = "Enter the delivery address") @Size(max = 255, message = "Use at most 255 characters")
            String deliveryAddress) {
    }

    public record CartLine(
            @NotNull(message = "Missing dish") Long menuItemId,
            @Min(value = 1, message = "Quantity must be at least 1")
            @Max(value = MAX_QUANTITY, message = "Quantity can be at most 25") int quantity) {
    }

    public record OrderLine(Long menuItemId, String name, BigDecimal unitPrice, int quantity, BigDecimal lineTotal) {

        static OrderLine from(OrderItem item) {
            return new OrderLine(item.getMenuItemId(), item.getItemName(), item.getUnitPrice(), item.getQuantity(),
                    item.getLineTotal());
        }
    }

    public record OrderResponse(String orderNumber, Long restaurantId, String restaurantName, OrderStatus status,
            PaymentMethod paymentMethod, PaymentStatus paymentStatus, String deliveryAddress, BigDecimal total,
            Instant createdAt, List<OrderLine> items) {

        static OrderResponse from(CustomerOrder o) {
            return new OrderResponse(o.getOrderNumber(), o.getRestaurant().getId(), o.getRestaurant().getName(),
                    o.getStatus(), o.getPaymentMethod(), o.getPaymentStatus(), o.getDeliveryAddress(), o.getTotal(),
                    o.getCreatedAt(), o.getItems().stream().map(OrderLine::from).toList());
        }
    }

    public record CheckoutResponse(List<OrderResponse> orders, BigDecimal grandTotal) {

        static CheckoutResponse of(List<CustomerOrder> orders) {
            List<OrderResponse> list = orders.stream().map(OrderResponse::from).toList();
            BigDecimal grand = list.stream().map(OrderResponse::total).reduce(BigDecimal.ZERO, BigDecimal::add);
            return new CheckoutResponse(list, grand);
        }
    }

    /** What a restaurant manager sees for each incoming order. */
    public record ManagerOrderResponse(String orderNumber, Instant createdAt, OrderStatus status,
            PaymentMethod paymentMethod, PaymentStatus paymentStatus, String customerUsername, String customerName,
            String customerPhone, String deliveryAddress, BigDecimal total, List<OrderLine> items) {

        static ManagerOrderResponse from(CustomerOrder o) {
            return new ManagerOrderResponse(o.getOrderNumber(), o.getCreatedAt(), o.getStatus(), o.getPaymentMethod(),
                    o.getPaymentStatus(), o.getCustomer().getUsername(), o.getCustomer().getFullName(),
                    o.getCustomer().getPhone(), o.getDeliveryAddress(), o.getTotal(),
                    o.getItems().stream().map(OrderLine::from).toList());
        }
    }
}
