package com.stakelite.controller;

import com.stakelite.dto.TransactionDto;
import com.stakelite.service.WalletService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wallet")
@RequiredArgsConstructor
public class WalletController {

    private final WalletService walletService;

    @GetMapping("/balance")
    public ResponseEntity<Map<String, BigDecimal>> getBalance(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(Map.of("balance", walletService.getBalance(user.getUsername())));
    }

    @PostMapping("/daily-reward")
    public ResponseEntity<Map<String, BigDecimal>> claimDailyReward(@AuthenticationPrincipal UserDetails user) {
        BigDecimal newBalance = walletService.claimDailyReward(user.getUsername());
        return ResponseEntity.ok(Map.of("balance", newBalance));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<TransactionDto>> getTransactions(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(walletService.getTransactionHistory(user.getUsername()));
    }
}
