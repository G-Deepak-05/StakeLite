package com.stakelite.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "bets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Bet {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GameType game;

    @Column(name = "bet_amount", nullable = false, precision = 18, scale = 2)
    private BigDecimal betAmount;

    @Column(nullable = false, length = 10)
    private String result;   // "win" or "lose"

    @Column(nullable = false, precision = 18, scale = 2)
    private BigDecimal payout;

    @Column(name = "server_seed_hash", nullable = false)
    private String serverSeedHash;

    @Column(name = "client_seed", nullable = false)
    private String clientSeed;

    @Column(nullable = false)
    private Long nonce;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    public enum GameType {
        DICE, CRASH, COINFLIP, ROULETTE, SLOTS, MINES, PLINKO, WHEEL, HILO, KENO, BLACKJACK, TOWER
    }
}
