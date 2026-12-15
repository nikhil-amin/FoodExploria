package com.foodexploria.menu;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;

import com.foodexploria.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;

class MenuIntegrationTest extends IntegrationTest {

    @Test
    void foodZoneListsTheSeededDishesWithTheirRestaurant() throws Exception {
        mvc.perform(get("/api/menu-items"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("Baahubali Thali")))
                .andExpect(jsonPath("$[?(@.name == 'Meurig Fish')].restaurantName", hasItem("Coastal Grill")))
                .andExpect(jsonPath("$[?(@.name == 'Meurig Fish')].price", hasItem(60.0)));
    }

    @Test
    void seededPhotosAreServed() throws Exception {
        mvc.perform(get("/images/seed/pizza.jpg")).andExpect(status().isOk());
    }

    @Test
    void addingADishNeedsARestaurantFirst() throws Exception {
        mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "Dosa", "50", "Crispy", JPEG)
                        .with(csrf()).session(newManager()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Add your restaurant under My Restaurant first."));
    }

    @Test
    void managerAddsADishWithAnUploadedPhoto() throws Exception {
        MockHttpSession manager = newManagerWithRestaurant("Upload Diner");
        String body = mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "Masala Dosa", "85.50",
                        "Crispy dosa with potato masala", PNG).with(csrf()).session(manager))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Masala Dosa"))
                .andExpect(jsonPath("$.price").value(85.5))
                .andExpect(jsonPath("$.restaurantName").value("Upload Diner"))
                .andExpect(jsonPath("$.imageUrl", startsWith("/images/uploads/")))
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(body, "$.imageUrl");
        mvc.perform(get(url)).andExpect(status().isOk()).andExpect(content().bytes(PNG));

        mvc.perform(get("/api/manager/menu-items").session(manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/menu-items")).andExpect(jsonPath("$[*].name", hasItem("Masala Dosa")));
    }

    @Test
    void uploadsAreCheckedByContent() throws Exception {
        MockHttpSession manager = newManagerWithRestaurant("Strict Diner");
        mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "Fake", "10", "Not an image",
                        "<?php echo 'hi'; ?>".getBytes()).with(csrf()).session(manager))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.image").value("Use a JPEG, PNG or WebP image."));
        mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "No photo", "10", "Missing", null)
                        .with(csrf()).session(manager))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.image").exists());
        byte[] tooBig = new byte[5 * 1024 * 1024 + 10];
        System.arraycopy(JPEG, 0, tooBig, 0, JPEG.length);
        mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "Huge", "10", "Too big", tooBig)
                        .with(csrf()).session(manager))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.image").value("The image must be 5 MB or smaller."));
    }

    @Test
    void dishFieldsAreValidated() throws Exception {
        MockHttpSession manager = newManagerWithRestaurant("Valid Diner");
        mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "", "0", "", JPEG)
                        .with(csrf()).session(manager))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.price").exists())
                .andExpect(jsonPath("$.errors.description").exists());
        mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", "Tea", "abc", "Hot tea", JPEG)
                        .with(csrf()).session(manager))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.price").value("Enter a valid value"));
    }

    @Test
    void editKeepsMultiWordValuesAndOptionalPhoto() throws Exception {
        MockHttpSession manager = newManagerWithRestaurant("Edit Diner");
        long id = addDish(manager, "Plain Idli", "30");
        String before = mvc.perform(get("/api/manager/menu-items").session(manager))
                .andReturn().getResponse().getContentAsString();
        String oldUrl = JsonPath.read(before, "$[0].imageUrl");

        mvc.perform(dishForm(HttpMethod.PUT, "/api/manager/menu-items/" + id, "Ghee Podi Idli Platter", "55",
                        "Soft idlis tossed in ghee and spicy podi", null).with(csrf()).session(manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Ghee Podi Idli Platter"))
                .andExpect(jsonPath("$.description").value("Soft idlis tossed in ghee and spicy podi"))
                .andExpect(jsonPath("$.imageUrl").value(oldUrl));

        String after = mvc.perform(dishForm(HttpMethod.PUT, "/api/manager/menu-items/" + id,
                        "Ghee Podi Idli Platter", "55", "New photo", PNG).with(csrf()).session(manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl", not(oldUrl)))
                .andReturn().getResponse().getContentAsString();
        String newUrl = JsonPath.read(after, "$.imageUrl");
        assertThat(Files.exists(UPLOADS.resolve(newUrl.substring("/images/uploads/".length())))).isTrue();
        assertThat(Files.exists(UPLOADS.resolve(oldUrl.substring("/images/uploads/".length())))).isFalse();
    }

    @Test
    void managersCannotTouchAnotherRestaurantsDishes() throws Exception {
        MockHttpSession owner = newManagerWithRestaurant("Owner Diner");
        MockHttpSession other = newManagerWithRestaurant("Other Diner");
        long id = addDish(owner, "Secret Recipe", "99");

        mvc.perform(dishForm(HttpMethod.PUT, "/api/manager/menu-items/" + id, "Hacked", "1", "Hacked", null)
                .with(csrf()).session(other)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/manager/menu-items").with(csrf()).session(other)
                .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[" + id + "]}"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/manager/menu-items").session(owner))
                .andExpect(jsonPath("$[0].name").value("Secret Recipe"));
        // Guests and customers cannot write at all.
        mvc.perform(delete("/api/manager/menu-items").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"ids\":[" + id + "]}")).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/manager/menu-items").with(csrf()).session(newCustomer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[" + id + "]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void managerDeletesSeveralDishesAtOnce() throws Exception {
        MockHttpSession manager = newManagerWithRestaurant("Delete Diner");
        long a = addDish(manager, "Vada", "20");
        long b = addDish(manager, "Pongal", "40");
        long c = addDish(manager, "Kesari", "35");

        mvc.perform(delete("/api/manager/menu-items").with(csrf()).session(manager)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[" + a + "," + c + "]}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/manager/menu-items").session(manager))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(b));

        mvc.perform(delete("/api/manager/menu-items").with(csrf()).session(manager)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[]}"))
                .andExpect(status().isBadRequest());
    }
}
