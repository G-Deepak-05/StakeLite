package com.stakelite.repository;

import com.stakelite.model.Transaction;
import com.stakelite.model.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TransactionRepository extends JpaRepository<Transaction, UUID> {

    List<Transaction> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("DELETE FROM Transaction t WHERE t.user = :user")
    void deleteAllByUser(@org.springframework.data.repository.query.Param("user") User user);
}
