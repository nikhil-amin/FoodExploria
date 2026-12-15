package com.foodexploria.storage;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Map;

import com.foodexploria.common.BadRequestException;
import com.foodexploria.config.AppProperties;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/** Validates uploads by content (not by file name or the browser's claimed type) and hands them to storage. */
@Service
public class ImageService {

    private final ImageStorage storage;
    private final long maxBytes;

    public ImageService(ImageStorage storage, AppProperties properties) {
        this.storage = storage;
        this.maxBytes = properties.storage().maxImageBytes();
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw invalid("Choose a photo of the dish.");
        }
        if (file.getSize() > maxBytes) {
            throw invalid("The image must be 5 MB or smaller.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        ImageType type = ImageType.detect(bytes);
        if (type == null) {
            throw invalid("Use a JPEG, PNG or WebP image.");
        }
        return storage.store(bytes, type);
    }

    public void deleteQuietly(String url) {
        if (url != null) {
            storage.delete(url);
        }
    }

    private static BadRequestException invalid(String message) {
        return new BadRequestException(message, Map.of("image", message));
    }
}
