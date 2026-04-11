package com.stakelite.dto;

import com.stakelite.model.Transaction.TransactionType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class TransactionDto {
    private UUID id;
    private TransactionType type;
    private BigDecimal amount;
    private Instant createdAt;
}
