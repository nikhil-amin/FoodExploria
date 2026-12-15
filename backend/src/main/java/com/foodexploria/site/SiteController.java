package com.foodexploria.site;

import com.foodexploria.config.AppProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Site", description = "Public contact details")
public class SiteController {

    public record SiteInfo(String supportEmail, String supportPhone, String facebookUrl, String instagramUrl,
            String xUrl) {
    }

    private final AppProperties properties;

    public SiteController(AppProperties properties) {
        this.properties = properties;
    }

    @GetMapping("/api/site")
    @Operation(summary = "Support contact details and social links")
    public SiteInfo site() {
        AppProperties.Site site = properties.site();
        return new SiteInfo(site.supportEmail(), site.supportPhone(), site.facebookUrl(), site.instagramUrl(),
                site.xUrl());
    }
}
