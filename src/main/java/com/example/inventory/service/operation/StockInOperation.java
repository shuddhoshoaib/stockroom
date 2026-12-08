package com.example.inventory.service.operation;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.entity.Product;
import com.example.inventory.enums.TransactionType;
import org.springframework.stereotype.Component;

@Component
public class StockInOperation extends AbstractStockOperation {
    @Override public TransactionType type() { return TransactionType.STOCK_IN; }

    @Override
    protected void applyTo(Product product, StockMovementRequest request) {
        product.increaseStock(positiveQuantity(request));
    }
}
