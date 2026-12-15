package com.foodexploria.auth;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import com.foodexploria.auth.AuthDtos.SignupRequest;
import com.foodexploria.auth.AuthDtos.UserResponse;
import com.foodexploria.common.ConflictException;
import com.foodexploria.common.NotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse signup(SignupRequest request) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        Map<String, String> errors = new LinkedHashMap<>();
        if (users.existsByUsernameIgnoreCase(username)) {
            errors.put("username", "This username is already taken");
        }
        if (users.existsByEmailIgnoreCase(email)) {
            errors.put("email", "An account with this email already exists");
        }
        if (!errors.isEmpty()) {
            throw new ConflictException("Please choose a different username or email.", errors);
        }
        User user = new User(username, email, passwordEncoder.encode(request.password()),
                request.fullName().trim(), request.phone().trim(), request.address().trim(), request.role());
        return UserResponse.from(users.save(user));
    }

    @Transactional(readOnly = true)
    public UserResponse profile(Long userId) {
        return users.findById(userId).map(UserResponse::from)
                .orElseThrow(() -> new NotFoundException("Account not found."));
    }

    @Transactional(readOnly = true)
    public User require(Long userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("Account not found."));
    }
}
