package com.foodexploria.menu;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class MenuDtos {

    private MenuDtos() {
    }

    /** Form fields sent as multipart alongside the optional {@code image} part. */
    public record MenuItemForm(
            @NotBlank(message = "Enter the dish name") @Size(max = 100, message = "Use at most 100 characters") String name,
            @NotNull(message = "Enter the price")
            @DecimalMin(value = "1", message = "The price must be at least ₹1")
            @DecimalMax(value = "100000", message = "The price must be at most ₹1,00,000")
            @Digits(integer = 6, fraction = 2, message = "Use at most two decimal places") BigDecimal price,
            @NotBlank(message = "Enter a short description") @Size(max = 500, message = "Use at most 500 characters") String description) {
    }

    public record DeleteRequest(@NotEmpty(message = "Select at least one dish") @Size(max = 200) List<@NotNull Long> ids) {
    }

    public record MenuItemResponse(Long id, String name, String description, BigDecimal price, String imageUrl,
            Long restaurantId, String restaurantName) {

        static MenuItemResponse from(MenuItem item) {
            return new MenuItemResponse(item.getId(), item.getName(), item.getDescription(), item.getPrice(),
                    item.getImageUrl(), item.getRestaurant().getId(), item.getRestaurant().getName());
        }
    }
}
