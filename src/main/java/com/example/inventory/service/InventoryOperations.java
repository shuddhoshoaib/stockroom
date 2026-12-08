package com.example.inventory.service;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.dto.Responses.MovementResponse;
import com.example.inventory.entity.UserAccount;

/** ABSTRACTION: controllers depend on this interface and never see repositories or locking. */
public interface InventoryOperations {
    MovementResponse stockIn(StockMovementRequest request, UserAccount user);
    MovementResponse stockOut(StockMovementRequest request, UserAccount user);
    MovementResponse adjust(StockMovementRequest request, UserAccount user);
}
