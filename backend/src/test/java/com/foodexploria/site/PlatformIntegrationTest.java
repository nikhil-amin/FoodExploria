package com.foodexploria.site;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.foodexploria.support.IntegrationTest;
import org.junit.jupiter.api.Test;

class PlatformIntegrationTest extends IntegrationTest {

    @Test
    void siteInfoIsPublic() throws Exception {
        mvc.perform(get("/api/site")).andExpect(status().isOk())
                .andExpect(jsonPath("$.supportEmail").value("support@foodexploria.example"));
    }

    @Test
    void openApiDocsAreServed() throws Exception {
        mvc.perform(get("/api/docs/openapi.json")).andExpect(status().isOk())
                .andExpect(jsonPath("$.info.title").value("FoodExploria API"))
                .andExpect(jsonPath("$.paths['/api/orders/checkout']").exists());
    }

    @Test
    void swaggerUiIsPublic() throws Exception {
        mvc.perform(get("/api/docs")).andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", "/api/swagger-ui/index.html"));
        mvc.perform(get("/api/swagger-ui/index.html")).andExpect(status().isOk());
    }

    @Test
    void healthCheckIsUp() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void errorsAreProblemDetails() throws Exception {
        mvc.perform(get("/api/orders/FE000000AAAAAA")).andExpect(status().isUnauthorized())
                .andExpect(header().string("Content-Type", "application/problem+json"))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void securityHeadersAreSet() throws Exception {
        mvc.perform(get("/api/site"))
                .andExpect(header().exists("Content-Security-Policy"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }
}
