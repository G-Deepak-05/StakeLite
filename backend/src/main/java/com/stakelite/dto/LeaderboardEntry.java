package com.stakelite.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
public class LeaderboardEntry {
    private int rank;
    private String email;      // partially masked
    private BigDecimal balance;
}
