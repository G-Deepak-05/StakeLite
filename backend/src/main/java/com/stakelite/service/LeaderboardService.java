package com.stakelite.service;

import com.stakelite.dto.LeaderboardEntry;
import com.stakelite.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class LeaderboardService {

    private final UserRepository userRepository;

    public List<LeaderboardEntry> getTopPlayers(int limit) {
        var users = userRepository.findTopByBalance(PageRequest.of(0, limit));
        List<LeaderboardEntry> entries = new ArrayList<>();
        for (int i = 0; i < users.size(); i++) {
            var user = users.get(i);
            entries.add(new LeaderboardEntry(i + 1, maskEmail(user.getEmail()), user.getBalance()));
        }
        return entries;
    }

    private String maskEmail(String email) {
        int atIndex = email.indexOf('@');
        if (atIndex <= 2) return "***" + email.substring(atIndex);
        return email.substring(0, 2) + "***" + email.substring(atIndex);
    }
}
