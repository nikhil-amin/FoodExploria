package com.foodexploria.storage;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ImageTypeTest {

    @Test
    void detectsFormatsFromTheirSignatures() {
        assertThat(ImageType.detect(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0})).isEqualTo(ImageType.JPEG);
        assertThat(ImageType.detect(new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}))
                .isEqualTo(ImageType.PNG);
        assertThat(ImageType.detect("RIFF\0\0\0\0WEBPVP8 ".getBytes())).isEqualTo(ImageType.WEBP);
    }

    @Test
    void rejectsAnythingElse() {
        assertThat(ImageType.detect("GIF89a".getBytes())).isNull();
        assertThat(ImageType.detect("<svg></svg>".getBytes())).isNull();
        assertThat(ImageType.detect(new byte[] {(byte) 0xFF})).isNull();
        assertThat(ImageType.detect(null)).isNull();
    }
}
