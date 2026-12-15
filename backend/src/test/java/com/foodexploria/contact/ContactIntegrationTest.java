package com.foodexploria.contact;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.foodexploria.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

class ContactIntegrationTest extends IntegrationTest {

    @Autowired
    ContactMessageRepository messages;

    private static String body(String message) {
        return """
                {"name":"Guest","email":"Guest@Example.com","mobile":"+91 90000 33333","subject":"Hello","message":"%s"}"""
                .formatted(message);
    }

    @Test
    void guestsCanSendAMessageAndItIsSaved() throws Exception {
        long before = messages.count();
        mvc.perform(post("/api/contact").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body("Loved the thali!"))).andExpect(status().isCreated());
        assertThat(messages.count()).isEqualTo(before + 1);
        assertThat(messages.findAll()).anySatisfy(m -> {
            assertThat(m.getMessage()).isEqualTo("Loved the thali!");
            assertThat(m.getEmail()).isEqualTo("guest@example.com");
        });
    }

    @Test
    void messagesAreLimitedTo140Characters() throws Exception {
        mvc.perform(post("/api/contact").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(body("x".repeat(141))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.message").value("Use at most 140 characters"));
        mvc.perform(post("/api/contact").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(body("x".repeat(140)))).andExpect(status().isCreated());
    }
}
