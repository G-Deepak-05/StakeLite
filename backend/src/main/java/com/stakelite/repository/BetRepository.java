package com.stakelite.repository;

import com.stakelite.model.Bet;
import com.stakelite.model.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface BetRepository extends JpaRepository<Bet, UUID> {

    List<Bet> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    @Query("SELECT COUNT(b) FROM Bet b WHERE b.user = :user")
    long countByUser(User user);

    @org.springframework.data.jpa.repository.Modifying
    @Query("DELETE FROM Bet b WHERE b.user = :user")
    void deleteAllByUser(@org.springframework.data.repository.query.Param("user") User user);
}
