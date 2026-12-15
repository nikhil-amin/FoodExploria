package com.foodexploria.storage;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;

import com.foodexploria.support.TestcontainersConfig;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

/**
 * Starts the whole app with {@code STORAGE_TYPE=s3}, the way production runs, and stores a photo through the
 * bean the app wires up. This catches wiring problems that the adapter-only test cannot see.
 */
@SpringBootTest
@Import(TestcontainersConfig.class)
class S3StorageAppIntegrationTest {

    private static final String BUCKET = "foodexploria-app";
    private static final String PUBLIC_BASE = "https://photos.foodexploria.example";

    private static final GenericContainer<?> S3 = new GenericContainer<>("adobe/s3mock:latest")
            .withEnv("COM_ADOBE_TESTING_S3MOCK_STORE_INITIAL_BUCKETS", BUCKET)
            .withEnv("initialBuckets", BUCKET)
            .withExposedPorts(9090)
            .waitingFor(Wait.forHttp("/").forPort(9090).forStatusCodeMatching(code -> code < 500));

    @DynamicPropertySource
    static void s3Storage(DynamicPropertyRegistry registry) {
        S3.start();
        // The app reads credentials the standard AWS way; system properties are one of those ways.
        System.setProperty("aws.accessKeyId", "test");
        System.setProperty("aws.secretAccessKey", "test");
        registry.add("app.storage.type", () -> "s3");
        registry.add("app.storage.s3.bucket", () -> BUCKET);
        registry.add("app.storage.s3.endpoint", S3StorageAppIntegrationTest::endpoint);
        registry.add("app.storage.s3.path-style", () -> "true");
        registry.add("app.storage.s3.public-base-url", () -> PUBLIC_BASE);
    }

    private static String endpoint() {
        return "http://" + S3.getHost() + ":" + S3.getMappedPort(9090);
    }

    @AfterAll
    static void stop() {
        System.clearProperty("aws.accessKeyId");
        System.clearProperty("aws.secretAccessKey");
        S3.stop();
    }

    @Autowired
    ImageStorage storage;

    @Test
    void appWiresS3StorageAndStoresPhotosInTheBucket() {
        assertThat(storage).isInstanceOf(S3ImageStorage.class);
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 4, 5, 6};

        String url = storage.store(png, ImageType.PNG);
        assertThat(url).startsWith(PUBLIC_BASE + "/dishes/");
        String key = url.substring(PUBLIC_BASE.length() + 1);

        try (S3Client client = S3Client.builder()
                .endpointOverride(URI.create(endpoint()))
                .region(Region.AP_SOUTH_1)
                .forcePathStyle(true)
                .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create("test", "test")))
                .build()) {
            assertThat(client.getObjectAsBytes(b -> b.bucket(BUCKET).key(key)).asByteArray()).isEqualTo(png);
        }
    }
}
