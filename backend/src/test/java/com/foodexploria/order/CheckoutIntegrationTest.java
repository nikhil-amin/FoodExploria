package com.foodexploria.order;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.foodexploria.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.ResultActions;

class CheckoutIntegrationTest extends IntegrationTest {

    MockHttpSession managerA;
    MockHttpSession managerB;
    long dosa;
    long coffee;
    long biryani;

    @BeforeEach
    void menu() throws Exception {
        managerA = newManagerWithRestaurant("Udupi Corner");
        managerB = newManagerWithRestaurant("Biryani Box");
        dosa = addDish(managerA, "Masala Dosa", "60");
        coffee = addDish(managerA, "Filter Coffee", "25.50");
        biryani = addDish(managerB, "Chicken Biryani", "180");
    }

    private ResultActions checkout(MockHttpSession customer, String key, String body) throws Exception {
        var request = post("/api/orders/checkout").with(csrf()).session(customer)
                .contentType(MediaType.APPLICATION_JSON).content(body);
        if (key != null) {
            request.header("Idempotency-Key", key);
        }
        return mvc.perform(request);
    }

    private String cart(String payment, String lines) {
        return """
                {"paymentMethod":"%s","deliveryAddress":"9 Home Street","items":[%s]}""".formatted(payment, lines);
    }

    @Test
    void cartWithTwoRestaurantsBecomesTwoOrdersPricedByTheServer() throws Exception {
        MockHttpSession customer = newCustomer();
        // The client tries to send its own price; it is ignored.
        String lines = """
                {"menuItemId":%d,"quantity":2,"price":1},{"menuItemId":%d,"quantity":1},
                {"menuItemId":%d,"quantity":1},{"menuItemId":%d,"quantity":3}"""
                .formatted(dosa, biryani, dosa, coffee);
        checkout(customer, UUID.randomUUID().toString(), cart("CASH_ON_DELIVERY", lines))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orders", hasSize(2)))
                .andExpect(jsonPath("$.orders[0].restaurantName").value("Udupi Corner"))
                .andExpect(jsonPath("$.orders[0].items", hasSize(2)))
                .andExpect(jsonPath("$.orders[0].items[0].quantity").value(3)) // 2 + 1 dosa merged
                .andExpect(jsonPath("$.orders[0].items[0].unitPrice").value(60.0))
                .andExpect(jsonPath("$.orders[0].total").value(256.5)) // 3*60 + 3*25.50
                .andExpect(jsonPath("$.orders[0].paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.orders[0].orderNumber", matchesPattern("FE\\d{6}[2-9A-HJKMNP-Z]{6}")))
                .andExpect(jsonPath("$.orders[1].restaurantName").value("Biryani Box"))
                .andExpect(jsonPath("$.orders[1].total").value(180.0))
                .andExpect(jsonPath("$.grandTotal").value(436.5));
    }

    @Test
    void repeatingACheckoutReturnsTheSameOrders() throws Exception {
        MockHttpSession customer = newCustomer();
        String key = UUID.randomUUID().toString();
        String body = cart("ONLINE_DEMO", "{\"menuItemId\":%d,\"quantity\":1}".formatted(biryani));
        String first = checkout(customer, key, body).andExpect(status().isCreated())
                .andExpect(jsonPath("$.orders[0].paymentStatus").value("PAID_DEMO"))
                .andReturn().getResponse().getContentAsString();
        String number = JsonPath.read(first, "$.orders[0].orderNumber");
        checkout(customer, key, body).andExpect(status().isOk())
                .andExpect(jsonPath("$.orders", hasSize(1)))
                .andExpect(jsonPath("$.orders[0].orderNumber").value(number));
        mvc.perform(get("/api/manager/orders").session(managerB))
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void checkoutRejectsBadCarts() throws Exception {
        MockHttpSession customer = newCustomer();
        String one = "{\"menuItemId\":%d,\"quantity\":1}".formatted(dosa);
        checkout(customer, null, cart("CASH_ON_DELIVERY", one)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.idempotencyKey").exists());
        checkout(customer, "not-a-uuid", cart("CASH_ON_DELIVERY", one)).andExpect(status().isBadRequest());
        String key = UUID.randomUUID().toString();
        checkout(customer, key, cart("CASH_ON_DELIVERY", "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.items").value("Your cart is empty"));
        checkout(customer, key, cart("CASH_ON_DELIVERY", "{\"menuItemId\":%d,\"quantity\":26}".formatted(dosa)))
                .andExpect(status().isBadRequest());
        checkout(customer, key, cart("CASH_ON_DELIVERY", "{\"menuItemId\":%d,\"quantity\":0}".formatted(dosa)))
                .andExpect(status().isBadRequest());
        checkout(customer, key, cart("CASH_ON_DELIVERY",
                "{\"menuItemId\":%d,\"quantity\":20},{\"menuItemId\":%d,\"quantity\":6}".formatted(dosa, dosa)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.items").value("You can order at most 25 of each dish."));
        checkout(customer, key, cart("CASH_ON_DELIVERY", "{\"menuItemId\":999999,\"quantity\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.items").exists());
        checkout(customer, key, cart("BITCOIN", one)).andExpect(status().isBadRequest());
        checkout(customer, key, """
                {"paymentMethod":"CASH_ON_DELIVERY","deliveryAddress":" ","items":[%s]}""".formatted(one))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.deliveryAddress").exists());
    }

    @Test
    void onlyCustomersCanOrder() throws Exception {
        String body = cart("CASH_ON_DELIVERY", "{\"menuItemId\":%d,\"quantity\":1}".formatted(dosa));
        checkout(managerA, UUID.randomUUID().toString(), body).andExpect(status().isForbidden());
        mvc.perform(post("/api/orders/checkout").with(csrf()).header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isUnauthorized());
    }

    @Test
    void customersSeeOnlyTheirOwnOrders() throws Exception {
        MockHttpSession customer = newCustomer();
        String body = checkout(customer, UUID.randomUUID().toString(),
                cart("CASH_ON_DELIVERY", "{\"menuItemId\":%d,\"quantity\":2}".formatted(coffee)))
                .andReturn().getResponse().getContentAsString();
        String number = JsonPath.read(body, "$.orders[0].orderNumber");

        mvc.perform(get("/api/orders/" + number).session(customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(51.0))
                .andExpect(jsonPath("$.items[0].name").value("Filter Coffee"));
        mvc.perform(get("/api/orders/" + number).session(newCustomer())).andExpect(status().isNotFound());
    }

    @Test
    void managersSeeOrdersForTheirOwnRestaurantOnly() throws Exception {
        MockHttpSession customer = newCustomer();
        checkout(customer, UUID.randomUUID().toString(), cart("CASH_ON_DELIVERY",
                "{\"menuItemId\":%d,\"quantity\":1},{\"menuItemId\":%d,\"quantity\":2}".formatted(dosa, biryani)))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/manager/orders").session(managerA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].items[0].name").value("Masala Dosa"))
                .andExpect(jsonPath("$[0].customerName").value("Test Person"))
                .andExpect(jsonPath("$[0].deliveryAddress").value("9 Home Street"))
                .andExpect(jsonPath("$[0].total").value(60.0));
        mvc.perform(get("/api/manager/orders").session(managerB))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].items[0].quantity").value(2));
    }

    @Test
    void pastOrdersKeepTheirPriceAfterTheMenuChanges() throws Exception {
        MockHttpSession customer = newCustomer();
        String body = checkout(customer, UUID.randomUUID().toString(),
                cart("CASH_ON_DELIVERY", "{\"menuItemId\":%d,\"quantity\":1}".formatted(dosa)))
                .andReturn().getResponse().getContentAsString();
        String number = JsonPath.read(body, "$.orders[0].orderNumber");
        mvc.perform(dishForm(org.springframework.http.HttpMethod.PUT, "/api/manager/menu-items/" + dosa,
                "Masala Dosa", "75", "Now pricier", null).with(csrf()).session(managerA)).andExpect(status().isOk());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/manager/menu-items")
                .with(csrf()).session(managerA).contentType(MediaType.APPLICATION_JSON)
                .content("{\"ids\":[" + dosa + "]}")).andExpect(status().isNoContent());
        mvc.perform(get("/api/orders/" + number).session(customer))
                .andExpect(jsonPath("$.items[0].unitPrice").value(60.0))
                .andExpect(jsonPath("$.items[0].name").value("Masala Dosa"))
                .andExpect(jsonPath("$.items[0].menuItemId").value(org.hamcrest.Matchers.nullValue()));
    }
}
