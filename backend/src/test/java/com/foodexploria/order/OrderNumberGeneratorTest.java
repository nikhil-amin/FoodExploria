package com.foodexploria.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

class OrderNumberGeneratorTest {

    @Test
    void usesTheIndianDateAndAnEasyToReadAlphabet() {
        // 20:00 UTC on 14 Dec is already 15 Dec in India.
        Clock clock = Clock.fixed(Instant.parse("2026-12-14T20:00:00Z"), ZoneOffset.UTC);
        String number = new OrderNumberGenerator(clock).next();
        assertThat(number).hasSize(14).startsWith("FE261215");
        assertThat(number.substring(8)).matches("[" + OrderNumberGenerator.ALPHABET + "]{6}");
        assertThat(number.substring(8)).doesNotContain("0", "O", "1", "I", "L");
    }

    @Test
    void numbersDoNotRepeatInPractice() {
        OrderNumberGenerator generator = new OrderNumberGenerator();
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 10_000; i++) {
            seen.add(generator.next());
        }
        assertThat(seen).hasSizeGreaterThan(9_990);
    }
}
