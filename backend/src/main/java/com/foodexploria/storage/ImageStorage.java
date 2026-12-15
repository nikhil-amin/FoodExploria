package com.foodexploria.storage;

/** Where uploaded dish photos live. Local disk in development, an S3-compatible bucket in production. */
public interface ImageStorage {

    /** Stores the image and returns the URL the browser should load it from. */
    String store(byte[] bytes, ImageType type);

    /** Deletes an image this storage created. URLs it did not create (such as bundled seed photos) are ignored. */
    void delete(String url);
}
