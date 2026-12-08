package com.example.inventory.controller;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.dto.Responses.MovementResponse;
import com.example.inventory.service.CurrentUserService;
import com.example.inventory.service.InventoryOperations;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {
    private final InventoryOperations inventory;   // depends on the abstraction, not InventoryService
    private final CurrentUserService currentUser;

    public InventoryController(InventoryOperations inventory, CurrentUserService currentUser) {
        this.inventory = inventory;
        this.currentUser = currentUser;
    }

    @PostMapping("/stock-in")
    @ResponseStatus(HttpStatus.CREATED)
    public MovementResponse stockIn(@RequestBody StockMovementRequest request) { return inventory.stockIn(request, currentUser.require()); }

    @PostMapping("/stock-out")
    @ResponseStatus(HttpStatus.CREATED)
    public MovementResponse stockOut(@RequestBody StockMovementRequest request) { return inventory.stockOut(request, currentUser.require()); }

    /** ADMIN only (enforced in SecurityConfig). */
    @PostMapping("/adjustment")
    @ResponseStatus(HttpStatus.CREATED)
    public MovementResponse adjustment(@RequestBody StockMovementRequest request) { return inventory.adjust(request, currentUser.require()); }
}
