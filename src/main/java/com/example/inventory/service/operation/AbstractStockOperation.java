package com.example.inventory.service.operation;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.exception.ApiException;

/** INHERITANCE (template method): shared steps live here, each subclass supplies only what differs. */
public abstract class AbstractStockOperation implements StockOperation {

    @Override
    public final InventoryTransaction execute(Product product, StockMovementRequest request, UserAccount user) {
        if (!product.isActive()) {
            throw ApiException.conflict("This product is inactive. Reactivate it before recording stock.");
        }
        int previous = product.getQuantity();
        applyTo(product, request);
        int now = product.getQuantity();
        String note = request.note() == null ? "" : request.note().trim();
        return new InventoryTransaction(product, user, type(), Math.abs(now - previous), previous, now, note);
    }

    /** Validate the request and change the product using its own methods. */
    protected abstract void applyTo(Product product, StockMovementRequest request);

    protected int positiveQuantity(StockMovementRequest request) {
        Integer q = request.quantity();
        if (q == null || q <= 0) throw ApiException.invalid("quantity", "Enter a quantity above 0");
        return q;
    }
}
