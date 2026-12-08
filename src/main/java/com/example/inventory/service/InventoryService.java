package com.example.inventory.service;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.dto.Responses.MovementResponse;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.exception.ApiException;
import com.example.inventory.repository.ProductRepository;
import com.example.inventory.repository.TransactionRepository;
import com.example.inventory.service.operation.StockOperation;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Class-level @Transactional: every public method (stock in/out/adjust) runs in one database transaction. */
@Service
@Transactional
public class InventoryService implements InventoryOperations {
    private final ProductRepository products;
    private final TransactionRepository transactions;
    private final Map<TransactionType, StockOperation> operations = new EnumMap<>(TransactionType.class);

    /** Spring injects every StockOperation bean; each one registers itself under its own type. */
    public InventoryService(ProductRepository products, TransactionRepository transactions, List<StockOperation> all) {
        this.products = products;
        this.transactions = transactions;
        for (StockOperation op : all) operations.put(op.type(), op);
    }

    @Override public MovementResponse stockIn(StockMovementRequest r, UserAccount u) { return record(TransactionType.STOCK_IN, r, u); }
    @Override public MovementResponse stockOut(StockMovementRequest r, UserAccount u) { return record(TransactionType.STOCK_OUT, r, u); }
    @Override public MovementResponse adjust(StockMovementRequest r, UserAccount u) { return record(TransactionType.ADJUSTMENT, r, u); }

    /** Quantity change and audit record commit together, or both roll back. */
    private MovementResponse record(TransactionType type, StockMovementRequest request, UserAccount user) {
        if (request.productId() == null) throw ApiException.invalid("productId", "Choose a product");
        Product product = products.findByIdForUpdate(request.productId())
                .orElseThrow(() -> ApiException.notFound("Product not found."));
        InventoryTransaction tx = operations.get(type).execute(product, request, user);   // polymorphic call
        products.save(product);
        return MovementResponse.from(transactions.save(tx));
    }
}
