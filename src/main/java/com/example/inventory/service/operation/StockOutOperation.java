package com.example.inventory.service.operation;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.entity.Product;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.exception.ApiException;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class StockOutOperation extends AbstractStockOperation {
    @Override public TransactionType type() { return TransactionType.STOCK_OUT; }

    @Override
    protected void applyTo(Product product, StockMovementRequest request) {
        int qty = positiveQuantity(request);
        if (qty > product.getQuantity()) {
            throw ApiException.conflict("Only " + product.getQuantity() + " on hand. You can't issue " + qty + ".",
                    Map.of("quantity", "Only " + product.getQuantity() + " available"));
        }
        product.decreaseStock(qty);
    }
}
