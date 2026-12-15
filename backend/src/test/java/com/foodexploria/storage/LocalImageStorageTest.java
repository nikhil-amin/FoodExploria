package com.foodexploria.storage;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;

import com.foodexploria.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LocalImageStorageTest {

    @TempDir
    Path dir;

    private LocalImageStorage storage() {
        return new LocalImageStorage(new AppProperties(
                new AppProperties.Storage("local", dir.resolve("uploads").toString(), 5_242_880, null), null));
    }

    @Test
    void storesUnderARandomNameAndDeletesIt() throws Exception {
        LocalImageStorage storage = storage();
        String url = storage.store(new byte[] {1, 2, 3}, ImageType.PNG);
        assertThat(url).matches("/images/uploads/[0-9a-f-]{36}\\.png");
        Path file = storage.root().resolve(url.substring("/images/uploads/".length()));
        assertThat(Files.readAllBytes(file)).containsExactly(1, 2, 3);
        storage.delete(url);
        assertThat(file).doesNotExist();
    }

    @Test
    void ignoresSeedPhotosAndPathTricks() throws Exception {
        Path outside = Files.writeString(dir.resolve("secret.png"), "keep me");
        LocalImageStorage storage = storage();
        storage.delete("/images/uploads/../secret.png");
        storage.delete("/images/seed/pizza.jpg");
        storage.delete(null);
        assertThat(outside).exists();
    }
}
