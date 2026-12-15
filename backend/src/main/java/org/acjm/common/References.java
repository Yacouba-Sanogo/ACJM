package org.acjm.common;

import java.security.SecureRandom;
import java.time.Year;

/** Références lisibles communiquées aux visiteurs (ex. MSG-2026-7K3QXP). */
public final class References {
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private References() {}

    public static String generate(String prefix) {
        StringBuilder sb = new StringBuilder(prefix).append('-').append(Year.now().getValue()).append('-');
        for (int i = 0; i < 6; i++) sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        return sb.toString();
    }
}
