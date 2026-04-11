package com.stakelite.service;

import com.stakelite.dto.TransactionDto;
import com.stakelite.model.Transaction;
import com.stakelite.model.User;
import com.stakelite.repository.TransactionRepository;
import com.stakelite.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WalletService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    @Value("${app.game.daily-reward-coins}")
    private int dailyRewardCoins;

    public BigDecimal getBalance(String email) {
        return findUser(email).getBalance();
    }

    @Transactional
    public BigDecimal claimDailyReward(String email) {
        User user = findUser(email);

        if (user.getLastDailyReward() != null) {
            Instant nextReward = user.getLastDailyReward().plus(24, ChronoUnit.HOURS);
            if (Instant.now().isBefore(nextReward)) {
                long secondsLeft = Instant.now().until(nextReward, ChronoUnit.SECONDS);
                throw new IllegalStateException("Daily reward available in " + formatTime(secondsLeft));
            }
        }

        BigDecimal reward = BigDecimal.valueOf(dailyRewardCoins);
        user.setBalance(user.getBalance().add(reward));
        user.setLastDailyReward(Instant.now());
        userRepository.save(user);

        transactionRepository.save(Transaction.builder()
                .user(user)
                .type(Transaction.TransactionType.DAILY_REWARD)
                .amount(reward)
                .build());

        return user.getBalance();
    }

    public List<TransactionDto> getTransactionHistory(String email) {
        User user = findUser(email);
        return transactionRepository
                .findByUserOrderByCreatedAtDesc(user, PageRequest.of(0, 50))
                .stream()
                .map(t -> TransactionDto.builder()
                        .id(t.getId())
                        .type(t.getType())
                        .amount(t.getAmount())
                        .createdAt(t.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    private String formatTime(long totalSeconds) {
        long hours = totalSeconds / 3600;
        long minutes = (totalSeconds % 3600) / 60;
        return hours + "h " + minutes + "m";
    }
}
