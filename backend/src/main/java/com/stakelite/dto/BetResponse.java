package com.stakelite.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder(toBuilder = true)
public class BetResponse {
    private UUID betId;
    private String result;          // "win" or "lose"
    private BigDecimal payout;
    private BigDecimal newBalance;
    private String serverSeedHash;
    private String clientSeed;
    private long nonce;
    private double rolledValue;
    private double multiplier;

    // Roulette
    private String rouletteOutcome;  // "red", "black", "green"
    private int rouletteNumber;      // 0-36

    // Slots
    private List<String> slotReels; // e.g. ["seven", "cherry", "bar"]

    // Mines
    private List<Integer> minePositions; // revealed mine positions on 5x5 grid

    // Plinko
    private int plinkoSlot;          // 0-8, which slot ball landed in
    private List<String> plinkoPath; // "L" or "R" for each row
}
