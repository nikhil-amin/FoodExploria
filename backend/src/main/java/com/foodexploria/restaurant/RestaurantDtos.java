package com.foodexploria.restaurant;

import java.time.Instant;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class RestaurantDtos {

    private RestaurantDtos() {
    }

    public record RestaurantRequest(
            @NotBlank(message = "Enter the restaurant name") @Size(max = 100, message = "Use at most 100 characters") String name,
            @NotBlank(message = "Enter the restaurant email") @Email(message = "Enter a valid email") @Size(max = 254) String email,
            @NotBlank(message = "Enter the contact number")
            @Pattern(regexp = "^[+0-9 ()-]{7,20}$", message = "Enter a valid contact number") String phone,
            @NotBlank(message = "Enter the address") @Size(max = 255, message = "Use at most 255 characters") String address) {
    }

    public record RestaurantResponse(Long id, String name, String email, String phone, String address,
            Instant createdAt) {

        static RestaurantResponse from(Restaurant r) {
            return new RestaurantResponse(r.getId(), r.getName(), r.getEmail(), r.getPhone(), r.getAddress(),
                    r.getCreatedAt());
        }
    }
}
