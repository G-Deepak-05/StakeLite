package com.stakelite.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class BetRequest {

    @NotNull
    @DecimalMin(value = "1.00", message = "Minimum bet is 1 coin")
    @DecimalMax(value = "10000.00", message = "Maximum bet is 10,000 coins")
    private BigDecimal betAmount;

    @NotBlank
    @Size(min = 8, max = 64)
    private String clientSeed;

    // Dice
    private Integer diceTarget;
    private Boolean diceOver;

    // Crash
    private Double crashTarget;

    // Roulette: "red", "black", "green"
    private String roulettePick;

    // Slots: no extra params needed

    // Mines: number of mines on 5x5 grid (1–24)
    private Integer mineCount;

    // Plinko: risk level "low", "medium", "high"
    private String plinkoRisk;

    // Wheel: "silver", "blue", "green", "yellow", "red"
    private String wheelPick;

    // HiLo: current card value (1-13) and guess ("higher"/"lower")
    private Integer hiloCurrentCard;
    private String hiloGuess;

    // Keno: exactly 5 numbers from 1-20
    private java.util.List<Integer> kenoNumbers;
}
