package com.stakelite.service;

import com.stakelite.model.User;
import com.stakelite.repository.BetRepository;
import com.stakelite.repository.TransactionRepository;
import com.stakelite.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final BetRepository betRepository;
    private final TransactionRepository transactionRepository;

    @Transactional
    public void deleteActivity(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        betRepository.deleteAllByUser(user);
        transactionRepository.deleteAllByUser(user);
    }

    @Transactional
    public void deleteAccount(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        betRepository.deleteAllByUser(user);
        transactionRepository.deleteAllByUser(user);
        userRepository.delete(user);
    }
}
