package com.foodexploria.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.foodexploria.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;

/**
 * Exercises the real cookie-to-header CSRF flow the React app uses. It runs in its own application
 * context because Spring Security's {@code csrf()} test helper, used by the other tests, swaps the token
 * repository of the shared filter chain.
 */
@TestPropertySource(properties = "spring.application.name=foodexploria-csrf-flow")
class CsrfBrowserFlowIntegrationTest extends IntegrationTest {

    private Cookie csrfCookie(MockHttpSession session) throws Exception {
        var request = get("/api/auth/csrf");
        if (session != null) {
            request.session(session);
        }
        Cookie token = mvc.perform(request)
                .andExpect(status().isNoContent())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false))
                .andReturn().getResponse().getCookie("XSRF-TOKEN");
        assertThat(token).isNotNull();
        return token;
    }

    @Test
    void signupLoginAndLogoutWorkWithTheCookieAndHeader() throws Exception {
        String username = unique("browser");
        Cookie token = csrfCookie(null);
        mvc.perform(post("/api/auth/signup").cookie(token).header("X-XSRF-TOKEN", token.getValue())
                        .contentType(MediaType.APPLICATION_JSON).content(signupJson("CUSTOMER", username)))
                .andExpect(status().isCreated());

        MockHttpSession session = (MockHttpSession) mvc.perform(post("/api/auth/login").cookie(token)
                        .header("X-XSRF-TOKEN", token.getValue()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"CUSTOMER\",\"username\":\"%s\",\"password\":\"secret-pass\"}"
                                .formatted(username)))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
        mvc.perform(get("/api/auth/me").session(session)).andExpect(jsonPath("$.username").value(username));

        Cookie fresh = csrfCookie(session);
        mvc.perform(post("/api/auth/logout").session(session).cookie(fresh).header("X-XSRF-TOKEN", fresh.getValue()))
                .andExpect(status().isNoContent());
    }

    @Test
    void aWrongHeaderIsRefused() throws Exception {
        Cookie token = csrfCookie(null);
        mvc.perform(post("/api/contact").cookie(token).header("X-XSRF-TOKEN", "forged")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
    }
}
