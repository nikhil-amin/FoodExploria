package com.foodexploria.support;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicInteger;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

/** Base for tests that run the whole app against PostgreSQL, through the real security filters. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfig.class)
public abstract class IntegrationTest {

    private static final AtomicInteger COUNTER = new AtomicInteger();
    protected static final Path UPLOADS;

    static {
        try {
            UPLOADS = Files.createTempDirectory("fe-uploads");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Smallest bytes our validator accepts as a JPEG. */
    protected static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 'J', 'F', 'I', 'F'};
    protected static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13};

    @DynamicPropertySource
    static void storage(DynamicPropertyRegistry registry) {
        registry.add("app.storage.type", () -> "local");
        registry.add("app.storage.local-dir", UPLOADS::toString);
    }

    @Autowired
    protected MockMvc mvc;

    protected static String unique(String prefix) {
        return prefix + System.nanoTime() % 1_000_000 + "_" + COUNTER.incrementAndGet();
    }

    protected String signupJson(String role, String username) {
        return """
                {"role":"%s","fullName":"Test Person","username":"%s","email":"%s@example.com",
                 "phone":"+91 90000 99999","address":"1 Test Street, Testville","password":"secret-pass"}
                """.formatted(role, username, username);
    }

    protected void signup(String role, String username) throws Exception {
        mvc.perform(post("/api/auth/signup").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content(signupJson(role, username))).andExpect(status().isCreated());
    }

    protected MockHttpSession login(String role, String username, String password) throws Exception {
        return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"%s","username":"%s","password":"%s"}""".formatted(role, username, password)))
                .andExpect(status().isOk())
                .andReturn().getRequest().getSession(false);
    }

    protected MockHttpSession newCustomer() throws Exception {
        String username = unique("cust");
        signup("CUSTOMER", username);
        return login("CUSTOMER", username, "secret-pass");
    }

    protected MockHttpSession newManager() throws Exception {
        String username = unique("mgr");
        signup("MANAGER", username);
        return login("MANAGER", username, "secret-pass");
    }

    /** A new manager with a registered restaurant. */
    protected MockHttpSession newManagerWithRestaurant(String restaurantName) throws Exception {
        MockHttpSession session = newManager();
        mvc.perform(post("/api/manager/restaurant").with(csrf()).session(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"%s","email":"r@example.com","phone":"+91 90000 11111","address":"2 Food Lane"}
                        """.formatted(restaurantName))).andExpect(status().isCreated());
        return session;
    }

    protected MockMultipartHttpServletRequestBuilder dishForm(HttpMethod method, String url, String name,
            String price, String description, byte[] image) {
        MockMultipartHttpServletRequestBuilder builder = multipart(method, url);
        if (image != null) {
            builder.file(new MockMultipartFile("image", "photo.jpg", "image/jpeg", image));
        }
        builder.param("name", name).param("price", price).param("description", description);
        return builder;
    }

    /** Adds a dish and returns its id. */
    protected long addDish(MockHttpSession manager, String name, String price) throws Exception {
        String body = mvc.perform(dishForm(HttpMethod.POST, "/api/manager/menu-items", name, price,
                        "A tasty test dish", JPEG).with(csrf()).session(manager))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$.id")).longValue();
    }

    protected String me(MockHttpSession session) throws Exception {
        return mvc.perform(get("/api/auth/me").session(session)).andReturn().getResponse().getContentAsString();
    }
}
