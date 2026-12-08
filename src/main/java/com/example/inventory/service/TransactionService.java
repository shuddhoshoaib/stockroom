package com.example.inventory.service;

import com.example.inventory.dto.Responses.TransactionResponse;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.repository.TransactionRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read-only: transactions are created by InventoryService and never edited or deleted. */
@Service
@Transactional(readOnly = true)
public class TransactionService {
    private final TransactionRepository transactions;

    public TransactionService(TransactionRepository transactions) { this.transactions = transactions; }

    public List<TransactionResponse> list(Long productId, TransactionType type, LocalDate from, LocalDate to, String q) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        LocalDateTime start = from == null ? null : from.atStartOfDay();
        LocalDateTime end = to == null ? null : to.plusDays(1).atStartOfDay();
        return transactions.findAllByOrderByCreatedAtDescIdDesc().stream()
                .filter(t -> productId == null || t.getProduct().getId().equals(productId))
                .filter(t -> type == null || t.getType() == type)
                .filter(t -> start == null || !t.getCreatedAt().isBefore(start))
                .filter(t -> end == null || t.getCreatedAt().isBefore(end))
                .filter(t -> needle.isEmpty() || haystack(t).contains(needle))
                .limit(500).map(TransactionResponse::from).toList();
    }

    private static String haystack(InventoryTransaction t) {
        return (t.getProduct().getName() + " " + t.getProduct().getSku() + " " + t.getUser().getFullName() + " " + (t.getNote() == null ? "" : t.getNote())).toLowerCase();
    }
}
