package com.foodexploria.restaurant;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.foodexploria.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;

class RestaurantIntegrationTest extends IntegrationTest {

    private static final String BODY = """
            {"name":"Test Dhaba","email":"dhaba@example.com","phone":"+91 90000 22222","address":"5 Highway Road"}""";

    @Test
    void managerRegistersExactlyOneRestaurant() throws Exception {
        MockHttpSession manager = newManager();
        mvc.perform(get("/api/manager/restaurant").session(manager)).andExpect(status().isNotFound());

        mvc.perform(post("/api/manager/restaurant").with(csrf()).session(manager)
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Test Dhaba"));
        mvc.perform(get("/api/manager/restaurant").session(manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.address").value("5 Highway Road"));

        mvc.perform(post("/api/manager/restaurant").with(csrf()).session(manager)
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("You already have a restaurant."));
    }

    @Test
    void restaurantFieldsAreValidated() throws Exception {
        mvc.perform(post("/api/manager/restaurant").with(csrf()).session(newManager())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"email\":\"bad\",\"phone\":\"1\",\"address\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.phone").exists())
                .andExpect(jsonPath("$.errors.address").exists());
    }

    @Test
    void onlyManagersCanUseTheControlPanel() throws Exception {
        mvc.perform(get("/api/manager/restaurant")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/manager/restaurant").session(newCustomer())).andExpect(status().isForbidden());
        mvc.perform(post("/api/manager/restaurant").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(BODY)).andExpect(status().isUnauthorized());
    }
}
