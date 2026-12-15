package com.foodexploria.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request and response bodies for the auth API. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record SignupRequest(
            @NotNull(message = "Choose customer or manager") Role role,
            @NotBlank(message = "Enter your full name") @Size(max = 100, message = "Use at most 100 characters") String fullName,
            @NotBlank(message = "Choose a username")
            @Pattern(regexp = "^[A-Za-z0-9_.]{3,30}$", message = "Use 3 to 30 letters, numbers, dots or underscores")
            String username,
            @NotBlank(message = "Enter your email") @Email(message = "Enter a valid email") @Size(max = 254) String email,
            @NotBlank(message = "Enter your contact number")
            @Pattern(regexp = "^[+0-9 ()-]{7,20}$", message = "Enter a valid contact number")
            String phone,
            @NotBlank(message = "Enter your address") @Size(max = 255, message = "Use at most 255 characters") String address,
            @NotBlank(message = "Choose a password") @Size(min = 8, max = 72, message = "Use 8 to 72 characters") String password) {
    }

    public record LoginRequest(
            @NotNull(message = "Choose customer or manager") Role role,
            @NotBlank(message = "Enter your username") String username,
            @NotBlank(message = "Enter your password") String password) {
    }

    public record UserResponse(Long id, String username, String fullName, String email, String phone,
            String address, Role role) {

        static UserResponse from(User user) {
            return new UserResponse(user.getId(), user.getUsername(), user.getFullName(), user.getEmail(),
                    user.getPhone(), user.getAddress(), user.getRole());
        }
    }
}
