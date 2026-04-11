package com.stakelite.service;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;

/**
 * Provably fair RNG using SHA-256 hashing.
 *
 * Roll = SHA256(serverSeed + ":" + clientSeed + ":" + nonce)
 * Result is derived from the first 8 hex chars of the hash → [0, 1) float.
 */
@Service
public class FairnessService {

    private final SecureRandom secureRandom = new SecureRandom();

    public String generateServerSeed() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    public String hashServerSeed(String serverSeed) {
        return sha256Hex(serverSeed);
    }

    /**
     * Returns a float in [0, 1) derived from the combined seeds.
     */
    public double roll(String serverSeed, String clientSeed, long nonce) {
        String input = serverSeed + ":" + clientSeed + ":" + nonce;
        String hash = sha256Hex(input);
        // Take first 8 hex chars → 32-bit unsigned int → divide by max
        long value = Long.parseUnsignedLong(hash.substring(0, 8), 16);
        return value / (double) 0xFFFFFFFFL;
    }

    /**
     * Dice: roll 0-100 (exclusive), win condition configurable.
     */
    public double rollDice(String serverSeed, String clientSeed, long nonce) {
        return BigDecimal.valueOf(roll(serverSeed, clientSeed, nonce) * 100)
                .setScale(2, RoundingMode.HALF_DOWN)
                .doubleValue();
    }

    /**
     * Crash: multiplier using standard house-edge formula.
     * Returns multiplier ≥ 1.0
     */
    public double rollCrash(String serverSeed, String clientSeed, long nonce, double houseEdge) {
        double r = roll(serverSeed, clientSeed, nonce);
        if (r < houseEdge) return 1.0; // instant crash
        double multiplier = (1.0 - houseEdge) / (1.0 - r);
        return Math.floor(multiplier * 100.0) / 100.0;
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashBytes = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashBytes);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }
}
