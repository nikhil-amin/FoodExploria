package com.foodexploria.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI foodExploriaOpenApi() {
        return new OpenAPI().info(new Info()
                .title("FoodExploria API")
                .version("2.0.0")
                .description("Order food online from local restaurants. Good Food is Good Mood.")
                .license(new License().name("MIT")));
    }
}
