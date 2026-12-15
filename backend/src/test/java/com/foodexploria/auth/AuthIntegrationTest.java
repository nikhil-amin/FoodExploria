package com.foodexploria.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.foodexploria.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;

class AuthIntegrationTest extends IntegrationTest {

    @Autowired
    UserRepository users;

    @Test
    void customerCanSignUpLogInAndLogOut() throws Exception {
        String username = unique("riya");
        mvc.perform(post("/api/auth/signup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(signupJson("CUSTOMER", username)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        MockHttpSession session = login("CUSTOMER", username, "secret-pass");
        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.fullName").value("Test Person"));

        mvc.perform(post("/api/auth/logout").with(csrf()).session(session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void passwordsAreStoredAsBcryptHashes() throws Exception {
        String username = unique("hash");
        signup("MANAGER", username);
        User user = users.findByUsernameIgnoreCase(username).orElseThrow();
        assertThat(user.getPasswordHash()).startsWith("{bcrypt}$2").doesNotContain("secret-pass");
    }

    @Test
    void duplicateUsernameAndEmailAreRefused() throws Exception {
        String username = unique("dup");
        signup("CUSTOMER", username);
        mvc.perform(post("/api/auth/signup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(signupJson("MANAGER", username.toUpperCase())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errors.username").exists())
                .andExpect(jsonPath("$.errors.email").exists());
    }

    @Test
    void signupValidatesEveryField() throws Exception {
        mvc.perform(post("/api/auth/signup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"CUSTOMER","fullName":"","username":"a b","email":"nope",
                                 "phone":"x","address":"","password":"short"}"""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.fullName").exists())
                .andExpect(jsonPath("$.errors.username").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.phone").exists())
                .andExpect(jsonPath("$.errors.address").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void wrongPasswordOrWrongLoginPageIsRefused() throws Exception {
        String username = unique("role");
        signup("CUSTOMER", username);
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"CUSTOMER\",\"username\":\"%s\",\"password\":\"wrong-pass\"}".formatted(username)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Username or password is invalid."));
        // A customer cannot sign in on the manager login page.
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"MANAGER\",\"username\":\"%s\",\"password\":\"secret-pass\"}".formatted(username)))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"CUSTOMER\",\"username\":\"nobody_here\",\"password\":\"secret-pass\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void seededDemoAccountsCanLogIn() throws Exception {
        login("CUSTOMER", "riya.customer", "demo1234");
        login("MANAGER", "meera.manager", "demo1234");
    }

    @Test
    void meIsUnauthorizedForGuests() throws Exception {
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Please log in to continue."));
    }

    @Test
    void stateChangingRequestsNeedTheCsrfToken() throws Exception {
        mvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                        .content(signupJson("CUSTOMER", unique("nocsrf"))))
                .andExpect(status().isForbidden());
    }
}
