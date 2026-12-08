package com.example.inventory.service.operation;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.entity.Product;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.exception.ApiException;
import org.springframework.stereotype.Component;

/** Corrects the recorded quantity to a physical count. Request carries the counted total as newQuantity. */
@Component
public class AdjustmentOperation extends AbstractStockOperation {
    @Override public TransactionType type() { return TransactionType.ADJUSTMENT; }

    @Override
    protected void applyTo(Product product, StockMovementRequest request) {
        Integer counted = request.newQuantity();
        if (counted == null || counted < 0) throw ApiException.invalid("newQuantity", "Enter the counted quantity (0 or more)");
        if (request.note() == null || request.note().isBlank()) throw ApiException.invalid("note", "Say why the count changed");
        if (counted == product.getQuantity()) {
            throw ApiException.invalid("newQuantity", "Same as the recorded quantity");
        }
        product.adjustTo(counted);
    }
}
