package com.example.inventory;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.example.inventory.dto.Requests.StockMovementRequest;
import com.example.inventory.entity.Category;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.Role;
import com.example.inventory.exception.ApiException;
import com.example.inventory.service.operation.StockInOperation;
import com.example.inventory.service.operation.StockOutOperation;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** Plain unit tests (no Spring, no database) for the core stock rules. */
class StockRulesTest {
    private final UserAccount user = new UserAccount("Test", "t@example.com", "x", Role.STAFF);

    private Product product(int qty) {
        Product p = new Product("Pen", "PEN-1", "", new Category("Stationery", ""), null, BigDecimal.TEN, 5);
        if (qty > 0) p.increaseStock(qty);
        return p;
    }

    @Test
    void stockInIncreasesQuantityAndRecordsBeforeAndAfter() {
        Product p = product(20);
        InventoryTransaction t = new StockInOperation().execute(p, new StockMovementRequest(1L, 8, null, "delivery"), user);
        assertEquals(28, p.getQuantity());
        assertEquals(20, t.getPreviousQuantity());
        assertEquals(28, t.getNewQuantity());
    }

    @Test
    void stockOutCannotTakeMoreThanIsOnHand() {
        Product p = product(3);
        assertThrows(ApiException.class, () -> new StockOutOperation().execute(p, new StockMovementRequest(1L, 4, null, ""), user));
        assertEquals(3, p.getQuantity());
    }

    @Test
    void quantityMustBePositive() {
        Product p = product(3);
        assertThrows(ApiException.class, () -> new StockInOperation().execute(p, new StockMovementRequest(1L, 0, null, ""), user));
    }

    @Test
    void productQuantityNeverGoesNegative() {
        assertThrows(IllegalStateException.class, () -> product(2).decreaseStock(5));
    }
}
