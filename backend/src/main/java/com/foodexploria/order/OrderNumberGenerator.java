package com.foodexploria.order;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import org.springframework.stereotype.Component;

/**
 * Order numbers like {@code FE261215K7Q2MX}: "FE", the date in India, then six random characters from an
 * alphabet without look-alikes (no 0/O, 1/I/L), so numbers are easy to read out over the phone.
 */
@Component
public class OrderNumberGenerator {

    static final String ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyMMdd");
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final SecureRandom random = new SecureRandom();
    private final Clock clock;

    public OrderNumberGenerator() {
        this(Clock.systemUTC());
    }

    OrderNumberGenerator(Clock clock) {
        this.clock = clock;
    }

    public String next() {
        StringBuilder sb = new StringBuilder("FE").append(LocalDate.now(clock.withZone(INDIA)).format(DATE));
        for (int i = 0; i < 6; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
