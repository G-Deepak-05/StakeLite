package com.stakelite.service;

import com.stakelite.dto.AuthResponse;
import com.stakelite.dto.LoginRequest;
import com.stakelite.dto.RegisterRequest;
import com.stakelite.model.Transaction;
import com.stakelite.model.User;
import com.stakelite.repository.TransactionRepository;
import com.stakelite.repository.UserRepository;
import com.stakelite.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import java.util.NoSuchElementException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Value("${app.game.starting-balance}")
    private int startingBalance;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already registered");
        }

        int initialBalance = (request.getGuestBalance() != null && request.getGuestBalance() > startingBalance)
                ? request.getGuestBalance()
                : startingBalance;

        User user = User.builder()
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .balance(BigDecimal.valueOf(initialBalance))
                .build();

        user = userRepository.save(user);

        // Record signup bonus transaction
        transactionRepository.save(Transaction.builder()
                .user(user)
                .type(Transaction.TransactionType.SIGNUP_BONUS)
                .amount(BigDecimal.valueOf(initialBalance))
                .build());

        String token = jwtUtil.generateToken(user.getEmail());
        return AuthResponse.builder()
                .token(token)
                .email(user.getEmail())
                .balance(user.getBalance())
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new NoSuchElementException("No account found with this email. Please register first."));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Incorrect password. Please try again.");
        }

        String token = jwtUtil.generateToken(user.getEmail());
        return AuthResponse.builder()
                .token(token)
                .email(user.getEmail())
                .balance(user.getBalance())
                .build();
    }
}
