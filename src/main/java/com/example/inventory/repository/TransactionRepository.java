package com.example.inventory.repository;

import com.example.inventory.entity.InventoryTransaction;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransactionRepository extends JpaRepository<InventoryTransaction, Long> {
    boolean existsByProductId(Long productId);

    List<InventoryTransaction> findAllByOrderByCreatedAtDescIdDesc();

    List<InventoryTransaction> findTop7ByOrderByCreatedAtDescIdDesc();

    long countByCreatedAtAfter(LocalDateTime time);
}
