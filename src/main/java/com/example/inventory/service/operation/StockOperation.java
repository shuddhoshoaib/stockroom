package com.example.inventory.service.operation;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.TransactionType;

/** ABSTRACTION + POLYMORPHISM: one contract, three behaviours (stock in, stock out, adjustment). */
public interface StockOperation {
    TransactionType type();

    /** Validates, changes the product's quantity and returns the (unsaved) audit record. */
    InventoryTransaction execute(Product product, StockMovementRequest request, UserAccount user);
}
