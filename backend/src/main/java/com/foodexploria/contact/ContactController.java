package com.foodexploria.contact;

import java.util.Locale;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Contact", description = "Contact Us form")
public class ContactController {

    public record ContactRequest(
            @NotBlank(message = "Enter your name") @Size(max = 100, message = "Use at most 100 characters") String name,
            @NotBlank(message = "Enter your email") @Email(message = "Enter a valid email") @Size(max = 254) String email,
            @NotBlank(message = "Enter your mobile number")
            @Pattern(regexp = "^[+0-9 ()-]{7,20}$", message = "Enter a valid mobile number") String mobile,
            @NotBlank(message = "Enter a subject") @Size(max = 150, message = "Use at most 150 characters") String subject,
            @NotBlank(message = "Enter your message") @Size(max = 140, message = "Use at most 140 characters") String message) {
    }

    private final ContactMessageRepository messages;

    public ContactController(ContactMessageRepository messages) {
        this.messages = messages;
    }

    @PostMapping("/api/contact")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @Operation(summary = "Save a message from the Contact Us form")
    public void send(@Valid @RequestBody ContactRequest request) {
        messages.save(new ContactMessage(request.name().trim(), request.email().trim().toLowerCase(Locale.ROOT),
                request.mobile().trim(), request.subject().trim(), request.message().trim()));
    }
}
