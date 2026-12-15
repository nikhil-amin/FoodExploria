package com.foodexploria.storage;

import java.net.URI;
import java.util.UUID;

import com.foodexploria.config.AppProperties;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3ClientBuilder;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

/**
 * Saves photos to an S3-compatible bucket (AWS S3, Cloudflare R2, MinIO). Credentials come from the
 * standard AWS sources, such as the AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY environment variables.
 */
@Component
@ConditionalOnProperty(prefix = "app.storage", name = "type", havingValue = "s3")
public class S3ImageStorage implements ImageStorage {

    private static final Logger log = LoggerFactory.getLogger(S3ImageStorage.class);

    private final S3Client client;
    private final String bucket;
    private final String keyPrefix;
    private final String publicBaseUrl;

    @Autowired
    public S3ImageStorage(AppProperties properties) {
        AppProperties.S3 s3 = properties.storage().s3();
        if (!StringUtils.hasText(s3.bucket())) {
            throw new IllegalStateException("app.storage.s3.bucket must be set when app.storage.type=s3");
        }
        S3ClientBuilder builder = S3Client.builder()
                .region(Region.of(s3.region()))
                .forcePathStyle(s3.pathStyle());
        if (StringUtils.hasText(s3.endpoint())) {
            builder.endpointOverride(URI.create(s3.endpoint()));
        }
        this.client = builder.build();
        this.bucket = s3.bucket();
        this.keyPrefix = s3.keyPrefix() == null ? "" : s3.keyPrefix();
        this.publicBaseUrl = stripSlash(StringUtils.hasText(s3.publicBaseUrl()) ? s3.publicBaseUrl()
                : "https://" + s3.bucket() + ".s3." + s3.region() + ".amazonaws.com");
    }

    S3ImageStorage(S3Client client, String bucket, String keyPrefix, String publicBaseUrl) {
        this.client = client;
        this.bucket = bucket;
        this.keyPrefix = keyPrefix;
        this.publicBaseUrl = stripSlash(publicBaseUrl);
    }

    @Override
    public String store(byte[] bytes, ImageType type) {
        String key = keyPrefix + UUID.randomUUID() + "." + type.extension();
        client.putObject(PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(type.contentType())
                .cacheControl("public, max-age=31536000, immutable")
                .build(), RequestBody.fromBytes(bytes));
        return publicBaseUrl + "/" + key;
    }

    @Override
    public void delete(String url) {
        String prefix = publicBaseUrl + "/" + keyPrefix;
        if (url == null || !url.startsWith(prefix)) {
            return;
        }
        String key = url.substring(publicBaseUrl.length() + 1);
        try {
            client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (RuntimeException e) {
            log.warn("Could not delete image {}", key, e);
        }
    }

    @PreDestroy
    void close() {
        client.close();
    }

    private static String stripSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
