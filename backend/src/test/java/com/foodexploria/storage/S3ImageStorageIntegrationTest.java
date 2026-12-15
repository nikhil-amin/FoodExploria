package com.foodexploria.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.net.URI;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

/** Runs the S3 adapter against Adobe's S3Mock, an S3-compatible server in Docker. */
class S3ImageStorageIntegrationTest {

    private static final GenericContainer<?> S3 = new GenericContainer<>("adobe/s3mock:latest")
            .withEnv("COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS", "foodexploria")
            .withEnv("initialBuckets", "foodexploria")
            .withExposedPorts(9090)
            .waitingFor(Wait.forHttp("/").forPort(9090).forStatusCodeMatching(code -> code < 500));

    private static S3Client client;

    @BeforeAll
    static void start() {
        S3.start();
        client = S3Client.builder()
                .endpointOverride(URI.create("http://" + S3.getHost() + ":" + S3.getMappedPort(9090)))
                .region(Region.AP_SOUTH_1)
                .forcePathStyle(true)
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create("test", "test")))
                .build();
    }

    @AfterAll
    static void stop() {
        client.close();
        S3.stop();
    }

    @Test
    void storesReadsBackAndDeletes() {
        S3ImageStorage storage = new S3ImageStorage(client, "foodexploria", "dishes/",
                "https://cdn.foodexploria.example/");
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};

        String url = storage.store(png, ImageType.PNG);
        assertThat(url).matches("https://cdn\\.foodexploria\\.example/dishes/[0-9a-f-]{36}\\.png");
        String key = url.substring("https://cdn.foodexploria.example/".length());

        ResponseBytes<GetObjectResponse> object = client.getObjectAsBytes(b -> b.bucket("foodexploria").key(key));
        assertThat(object.asByteArray()).isEqualTo(png);
        assertThat(object.response().contentType()).isEqualTo("image/png");

        storage.delete("/images/seed/pizza.jpg"); // not ours: ignored
        storage.delete(url);
        assertThatThrownBy(() -> client.getObjectAsBytes(b -> b.bucket("foodexploria").key(key)))
                .isInstanceOf(NoSuchKeyException.class);
    }
}
