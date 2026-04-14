package com.stakelite.service;

import com.stakelite.dto.BetRequest;
import com.stakelite.dto.BetResponse;
import com.stakelite.model.Bet;
import com.stakelite.model.Transaction;
import com.stakelite.model.User;
import com.stakelite.repository.BetRepository;
import com.stakelite.repository.TransactionRepository;
import com.stakelite.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class GameService {

    private final UserRepository userRepository;
    private final BetRepository betRepository;
    private final TransactionRepository transactionRepository;
    private final FairnessService fairnessService;

    @Value("${app.game.house-edge}")
    private double houseEdge;

    // ── Dice ─────────────────────────────────────────────────────────────────
    @Transactional
    public BetResponse playDice(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        int target = request.getDiceTarget() != null ? request.getDiceTarget() : 50;
        boolean over = request.getDiceOver() != null ? request.getDiceOver() : true;

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.rollDice(serverSeed, request.getClientSeed(), nonce);

        boolean won = over ? rolled > target : rolled < target;
        double winChance = over ? (100.0 - target) / 100.0 : target / 100.0;
        double multiplier = (1.0 - houseEdge) / winChance;
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        return processBet(user, request, Bet.GameType.DICE, serverSeed, nonce, won, payout, rolled, won ? multiplier : 0);
    }

    // ── Coin Flip ─────────────────────────────────────────────────────────────
    @Transactional
    public BetResponse playCoinFlip(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.roll(serverSeed, request.getClientSeed(), nonce);

        boolean won = rolled < 0.5;
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(2.0 * (1.0 - houseEdge))).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        return processBet(user, request, Bet.GameType.COINFLIP, serverSeed, nonce, won, payout, rolled * 100, won ? 2.0 * (1.0 - houseEdge) : 0);
    }

    // ── Crash ─────────────────────────────────────────────────────────────────
    @Transactional
    public BetResponse playCrash(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        double cashOutAt = request.getCrashTarget() != null ? request.getCrashTarget() : 2.0;

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double crashPoint = fairnessService.rollCrash(serverSeed, request.getClientSeed(), nonce, houseEdge);

        boolean won = crashPoint >= cashOutAt;
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(cashOutAt)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        return processBet(user, request, Bet.GameType.CRASH, serverSeed, nonce, won, payout, crashPoint, cashOutAt);
    }

    // ── Roulette ──────────────────────────────────────────────────────────────
    // European-style: 0-36, red=18 numbers, black=18, green=0 only
    private static final int[] RED_NUMBERS = {1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36};

    @Transactional
    public BetResponse playRoulette(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String pick = request.getRoulettePick() != null ? request.getRoulettePick().toLowerCase() : "red";
        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.roll(serverSeed, request.getClientSeed(), nonce);

        int number = (int) (rolled * 37);   // 0-36
        String outcome = getRouletteColor(number);
        boolean won = outcome.equals(pick);

        double multiplier = pick.equals("green") ? 14.0 : 2.0 * (1.0 - houseEdge);
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        BetResponse base = processBet(user, request, Bet.GameType.ROULETTE, serverSeed, nonce, won, payout, number, won ? multiplier : 0);
        return base.toBuilder()
                .rouletteOutcome(outcome)
                .rouletteNumber(number)
                .build();
    }

    private String getRouletteColor(int number) {
        if (number == 0) return "green";
        for (int r : RED_NUMBERS) if (r == number) return "red";
        return "black";
    }

    // ── Slots ─────────────────────────────────────────────────────────────────
    private static final String[] SYMBOLS = {"seven", "diamond", "bar", "cherry", "lemon", "grape"};
    // Payout multipliers for 3-of-a-kind (index matches SYMBOLS)
    private static final double[] SLOT_PAYOUTS = {50.0, 20.0, 10.0, 5.0, 3.0, 2.0};

    @Transactional
    public BetResponse playSlots(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;

        // Roll 3 reels independently
        List<String> reels = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            double r = fairnessService.roll(serverSeed, request.getClientSeed(), nonce + i);
            reels.add(SYMBOLS[(int) (r * SYMBOLS.length)]);
        }

        boolean won = reels.get(0).equals(reels.get(1)) && reels.get(1).equals(reels.get(2));
        double multiplier = 0;
        if (won) {
            for (int i = 0; i < SYMBOLS.length; i++) {
                if (SYMBOLS[i].equals(reels.get(0))) { multiplier = SLOT_PAYOUTS[i]; break; }
            }
        }

        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        BetResponse base = processBet(user, request, Bet.GameType.SLOTS, serverSeed, nonce, won, payout, 0, multiplier);
        return base.toBuilder().slotReels(reels).build();
    }

    // ── Mines ─────────────────────────────────────────────────────────────────
    // 5x5 grid (25 tiles). User picks mine count (1-24).
    // Server reveals mine positions. Win if 0 revealed mines.
    // Multiplier scales with mine density.
    @Transactional
    public BetResponse playMines(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        int mines = request.getMineCount() != null
                ? Math.min(Math.max(request.getMineCount(), 1), 24)
                : 3;

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.roll(serverSeed, request.getClientSeed(), nonce);

        // Determine mine positions deterministically from seed
        List<Integer> positions = new ArrayList<>();
        for (int i = 0; i < 25; i++) positions.add(i);
        // Shuffle using rolled value as seed offset
        long shuffleSeed = (long) (rolled * Long.MAX_VALUE);
        Collections.shuffle(positions, new java.util.Random(shuffleSeed));
        List<Integer> minePositions = positions.subList(0, mines);

        // Safe tiles = 25 - mines. Multiplier: (25 / safe) ^ (safe/5) with house edge
        int safe = 25 - mines;
        double multiplier = Math.pow(25.0 / safe, safe / 5.0) * (1.0 - houseEdge);
        multiplier = Math.floor(multiplier * 100.0) / 100.0;

        // Win: first revealed tile (position 0 after shuffle) is safe
        boolean won = !minePositions.contains(positions.get(0));
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        BetResponse base = processBet(user, request, Bet.GameType.MINES, serverSeed, nonce, won, payout, rolled, won ? multiplier : 0);
        return base.toBuilder().minePositions(new ArrayList<>(minePositions)).build();
    }

    // ── Plinko ────────────────────────────────────────────────────────────────
    // 8-row board, ball lands in slot 0-8
    private static final double[][] PLINKO_MULTIPLIERS = {
            {5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6},  // low risk
            {13.0, 3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13.0}, // medium risk
            {29.0, 4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29.0}  // high risk
    };

    @Transactional
    public BetResponse playPlinko(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String risk = request.getPlinkoRisk() != null ? request.getPlinkoRisk().toLowerCase() : "low";
        int riskIndex = risk.equals("high") ? 2 : risk.equals("medium") ? 1 : 0;

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;

        // Simulate ball path — 8 rows, each row go L or R
        int slot = 0;
        List<String> path = new ArrayList<>();
        for (int row = 0; row < 8; row++) {
            double r = fairnessService.roll(serverSeed, request.getClientSeed(), nonce + row);
            if (r >= 0.5) { slot++; path.add("R"); } else { path.add("L"); }
        }

        double multiplier = PLINKO_MULTIPLIERS[riskIndex][slot];
        BigDecimal payout = request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN);
        boolean won = multiplier >= 1.0;

        BetResponse base = processBet(user, request, Bet.GameType.PLINKO, serverSeed, nonce, won, payout, slot, multiplier);
        return base.toBuilder().plinkoSlot(slot).plinkoPath(path).build();
    }

    // ── Wheel ─────────────────────────────────────────────────────────────────
    // 20 segments: 8 silver, 6 blue, 3 green, 2 yellow, 1 red
    private static final String[] WHEEL_SEGMENTS = {
        "silver","silver","silver","silver","silver","silver","silver","silver",
        "blue","blue","blue","blue","blue","blue",
        "green","green","green",
        "yellow","yellow",
        "red"
    };
    private static final Map<String, Double> WHEEL_PAYOUTS = Map.of(
        "silver", 20.0 / 8,
        "blue",   20.0 / 6,
        "green",  20.0 / 3,
        "yellow", 20.0 / 2,
        "red",    20.0 / 1
    );

    @Transactional
    public BetResponse playWheel(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String pick = request.getWheelPick() != null ? request.getWheelPick().toLowerCase() : "silver";
        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.roll(serverSeed, request.getClientSeed(), nonce);

        int segment = (int) (rolled * 20);
        String outcome = WHEEL_SEGMENTS[segment];
        boolean won = outcome.equals(pick);

        double rawMult = WHEEL_PAYOUTS.getOrDefault(pick, 0.0);
        double multiplier = won ? rawMult * (1.0 - houseEdge) : 0.0;
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        BetResponse base = processBet(user, request, Bet.GameType.WHEEL, serverSeed, nonce, won, payout, segment, multiplier);
        return base.toBuilder().wheelSegment(segment).build();
    }

    // ── HiLo ──────────────────────────────────────────────────────────────────
    // Card values: 1 (Ace) through 13 (King). Player guesses higher or lower.
    @Transactional
    public BetResponse playHiLo(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        int currentCard = request.getHiloCurrentCard() != null
                ? Math.min(Math.max(request.getHiloCurrentCard(), 1), 13) : 7;
        String guess = request.getHiloGuess() != null ? request.getHiloGuess().toLowerCase() : "higher";

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.roll(serverSeed, request.getClientSeed(), nonce);

        int nextCard = (int) (rolled * 13) + 1; // 1-13

        boolean won = "higher".equals(guess) ? nextCard > currentCard : nextCard < currentCard;
        int winningCount = "higher".equals(guess) ? (13 - currentCard) : (currentCard - 1);
        double multiplier = winningCount > 0
                ? Math.floor((1.0 - houseEdge) / (winningCount / 13.0) * 100) / 100.0
                : 0.0;

        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        BetResponse base = processBet(user, request, Bet.GameType.HILO, serverSeed, nonce, won, payout, nextCard, won ? multiplier : 0);
        return base.toBuilder().hiloNextCard(nextCard).build();
    }

    // ── Keno ──────────────────────────────────────────────────────────────────
    // Pick exactly 5 numbers from 1-20; system draws 5. Payouts by match count.
    private static final double[] KENO_PAYOUTS = {0, 0, 1.5, 5.0, 40.0, 500.0};

    @Transactional
    public BetResponse playKeno(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        List<Integer> picks = request.getKenoNumbers();
        if (picks == null || picks.size() != 5) {
            throw new IllegalArgumentException("Exactly 5 numbers must be picked");
        }

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        double rolled = fairnessService.roll(serverSeed, request.getClientSeed(), nonce);

        List<Integer> pool = new ArrayList<>();
        for (int i = 1; i <= 20; i++) pool.add(i);
        long shuffleSeed = (long) (rolled * Long.MAX_VALUE);
        Collections.shuffle(pool, new java.util.Random(shuffleSeed));
        List<Integer> drawn = pool.subList(0, 5);

        Set<Integer> drawnSet = new HashSet<>(drawn);
        int matches = (int) picks.stream().filter(drawnSet::contains).count();

        double multiplier = matches < KENO_PAYOUTS.length ? KENO_PAYOUTS[matches] : 0;
        boolean won = multiplier > 0;
        BigDecimal payout = request.getBetAmount()
                .multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN);

        BetResponse base = processBet(user, request, Bet.GameType.KENO, serverSeed, nonce, won, payout, matches, multiplier);
        return base.toBuilder().kenoDrawn(new ArrayList<>(drawn)).kenoMatches(matches).build();
    }

    // ── Blackjack ─────────────────────────────────────────────────────────────
    // 10 pre-generated cards (values 1–13). Layout:
    //   [p0, p1, d0, d1(hole), hit0, hit1, hit2, dhit0, dhit1, dhit2]
    // Player and dealer both use basic strategy: hit if hand value < 17.
    // Payout: natural blackjack (21 in 2 cards) = 2.4×, regular win = 1.98×,
    //         push (tie) = 1.0× (bet returned), lose = 0.
    @Transactional
    public BetResponse playBlackjack(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;

        // Generate 10 card values (1-13)
        List<Integer> cards = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            double r = fairnessService.roll(serverSeed, request.getClientSeed(), nonce + i);
            cards.add((int) (r * 13) + 1);
        }

        // Build player and dealer starting hands
        List<Integer> playerHand = new ArrayList<>(List.of(cards.get(0), cards.get(1)));
        List<Integer> dealerHand = new ArrayList<>(List.of(cards.get(2), cards.get(3)));

        // Player basic strategy: hit if < 17
        int hitIdx = 4;
        while (bjHandValue(playerHand) < 17 && hitIdx < 7) {
            playerHand.add(cards.get(hitIdx++));
        }

        int playerValue = bjHandValue(playerHand);
        boolean playerBust = playerValue > 21;
        boolean playerBlackjack = playerHand.size() == 2 && playerValue == 21;

        boolean won = false;
        double multiplier = 0;
        BigDecimal payout = BigDecimal.ZERO;

        if (!playerBust) {
            // Dealer plays to 17
            int dHitIdx = 7;
            while (bjHandValue(dealerHand) < 17 && dHitIdx < 10) {
                dealerHand.add(cards.get(dHitIdx++));
            }
            int dealerValue = bjHandValue(dealerHand);
            boolean dealerBust = dealerValue > 21;

            if (dealerBust || playerValue > dealerValue) {
                won = true;
                multiplier = playerBlackjack ? 2.4 : (2.0 * (1.0 - houseEdge));
            } else if (playerValue == dealerValue) {
                // Push — return the bet
                won = true;
                multiplier = 1.0;
            }
        }

        if (won) {
            payout = request.getBetAmount()
                    .multiply(BigDecimal.valueOf(multiplier))
                    .setScale(2, RoundingMode.HALF_DOWN);
        }

        BetResponse base = processBet(user, request, Bet.GameType.BLACKJACK,
                serverSeed, nonce, won, payout, playerValue, won ? multiplier : 0);
        return base.toBuilder().blackjackCards(cards).build();
    }

    private int bjHandValue(List<Integer> cards) {
        int total = 0, aces = 0;
        for (int c : cards) {
            if (c == 1) { aces++; total += 11; }
            else if (c >= 11) total += 10;
            else total += c;
        }
        while (total > 21 && aces > 0) { total -= 10; aces--; }
        return total;
    }

    // ── Tower ─────────────────────────────────────────────────────────────────
    // 8 floors, 3 tiles per floor, 1 bomb per floor.
    // Server generates a bomb position and a player pick for each floor.
    // floorsCleared = number of floors where pick ≠ bomb (player is safe).
    // Multipliers (with 0.99 house edge): floor N → 0.99 * (1.5)^N
    private static final double[] TOWER_MULTS = {0, 1.49, 2.22, 3.30, 4.92, 7.33, 10.92, 16.27, 24.24};

    @Transactional
    public BetResponse playTower(String email, BetRequest request) {
        User user = getUser(email);
        validateBet(user, request.getBetAmount());

        String serverSeed = fairnessService.generateServerSeed();
        long nonce = betRepository.countByUser(user) + 1;
        int floors = 8;

        List<Integer> bombPositions = new ArrayList<>();
        List<Integer> playerPicks = new ArrayList<>();

        for (int i = 0; i < floors; i++) {
            double bombR = fairnessService.roll(serverSeed, request.getClientSeed(), nonce + i);
            bombPositions.add((int) (bombR * 3));
            double pickR = fairnessService.roll(serverSeed, request.getClientSeed(), nonce + floors + i);
            playerPicks.add((int) (pickR * 3));
        }

        int floorsCleared = 0;
        for (int i = 0; i < floors; i++) {
            if (playerPicks.get(i).equals(bombPositions.get(i))) break;
            floorsCleared++;
        }

        boolean won = floorsCleared > 0;
        double multiplier = floorsCleared < TOWER_MULTS.length ? TOWER_MULTS[floorsCleared] : 0;
        BigDecimal payout = won
                ? request.getBetAmount().multiply(BigDecimal.valueOf(multiplier)).setScale(2, RoundingMode.HALF_DOWN)
                : BigDecimal.ZERO;

        BetResponse base = processBet(user, request, Bet.GameType.TOWER,
                serverSeed, nonce, won, payout, floorsCleared, won ? multiplier : 0);
        return base.toBuilder()
                .towerBombPositions(bombPositions)
                .towerPlayerPicks(playerPicks)
                .towerFloorsCleared(floorsCleared)
                .build();
    }

    // ── Shared ────────────────────────────────────────────────────────────────
    private BetResponse processBet(User user, BetRequest request, Bet.GameType game,
                                   String serverSeed, long nonce, boolean won,
                                   BigDecimal payout, double rolledValue, double multiplier) {
        user.setBalance(user.getBalance().subtract(request.getBetAmount()));
        transactionRepository.save(Transaction.builder()
                .user(user).type(Transaction.TransactionType.BET).amount(request.getBetAmount().negate()).build());

        if (won && payout.compareTo(BigDecimal.ZERO) > 0) {
            user.setBalance(user.getBalance().add(payout));
            transactionRepository.save(Transaction.builder()
                    .user(user).type(Transaction.TransactionType.WIN).amount(payout).build());
        }

        userRepository.save(user);

        Bet bet = betRepository.save(Bet.builder()
                .user(user).game(game).betAmount(request.getBetAmount())
                .result(won ? "win" : "lose").payout(payout)
                .serverSeedHash(fairnessService.hashServerSeed(serverSeed))
                .clientSeed(request.getClientSeed()).nonce(nonce)
                .build());

        return BetResponse.builder()
                .betId(bet.getId()).result(won ? "win" : "lose")
                .payout(payout).newBalance(user.getBalance())
                .serverSeedHash(bet.getServerSeedHash()).clientSeed(bet.getClientSeed())
                .nonce(nonce).rolledValue(rolledValue).multiplier(multiplier)
                .build();
    }

    private void validateBet(User user, BigDecimal betAmount) {
        if (user.getBalance().compareTo(betAmount) < 0) {
            throw new IllegalStateException("Insufficient balance");
        }
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }
}
