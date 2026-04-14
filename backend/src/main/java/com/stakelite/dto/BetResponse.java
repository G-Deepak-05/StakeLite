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

    // Wheel
    private Integer wheelSegment;    // 0-19, which segment the wheel landed on

    // HiLo
    private Integer hiloNextCard;    // 1-13, the revealed next card

    // Keno
    private List<Integer> kenoDrawn;  // 5 drawn numbers from 1-20
    private Integer kenoMatches;      // number of player picks that matched

    // Blackjack: 10 card values (1-13) in order:
    // [p0,p1,d0,d1,hit0,hit1,hit2,dhit0,dhit1,dhit2]
    private List<Integer> blackjackCards;

    // Tower: 8-floor climb, 3 tiles per floor, 1 bomb per floor
    private List<Integer> towerBombPositions;  // bomb tile index (0-2) per floor
    private List<Integer> towerPlayerPicks;    // player tile index (0-2) per floor
    private Integer towerFloorsCleared;        // how many floors were safely passed (0-8)
}
