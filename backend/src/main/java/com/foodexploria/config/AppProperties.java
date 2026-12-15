package com.foodexploria.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Application settings bound from the {@code app.*} properties. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(@DefaultValue Storage storage, @DefaultValue Site site) {

    public record Storage(
            @DefaultValue("local") String type,
            @DefaultValue("./data/uploads") String localDir,
            @DefaultValue("5242880") long maxImageBytes,
            @DefaultValue S3 s3) {
    }

    /** S3-compatible bucket settings (AWS S3, Cloudflare R2, MinIO). */
    public record S3(
            String bucket,
            @DefaultValue("ap-south-1") String region,
            String endpoint,
            @DefaultValue("false") boolean pathStyle,
            String publicBaseUrl,
            @DefaultValue("dishes/") String keyPrefix) {
    }

    /** Contact details and social links shown on the Contact Us page. */
    public record Site(
            @DefaultValue("support@foodexploria.example") String supportEmail,
            @DefaultValue("+91 00000 00000") String supportPhone,
            @DefaultValue("https://www.facebook.com/") String facebookUrl,
            @DefaultValue("https://www.instagram.com/") String instagramUrl,
            @DefaultValue("https://x.com/") String xUrl) {
    }
}
