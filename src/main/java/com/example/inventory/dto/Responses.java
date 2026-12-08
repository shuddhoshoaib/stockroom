package com.example.inventory.dto;

import com.example.inventory.entity.Category;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.Supplier;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.Role;
import com.example.inventory.enums.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Response bodies. Field names match what the Stockroom frontend reads. */
public final class Responses {
    private Responses() { }

    private static String s(String v) { return v == null ? "" : v; }

    public record UserResponse(Long id, String fullName, String email, Role role, boolean active, LocalDateTime createdAt) {
        public static UserResponse from(UserAccount u) {
            return new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getRole(), u.isActive(), u.getCreatedAt());
        }
    }

    public record CategoryResponse(Long id, String name, String description, boolean active, long productCount) {
        public static CategoryResponse from(Category c, long productCount) {
            return new CategoryResponse(c.getId(), c.getName(), s(c.getDescription()), c.isActive(), productCount);
        }
    }

    public record SupplierResponse(Long id, String name, String phone, String email, String address, boolean active) {
        public static SupplierResponse from(Supplier x) {
            return new SupplierResponse(x.getId(), x.getName(), s(x.getPhone()), s(x.getEmail()), s(x.getAddress()), x.isActive());
        }
    }

    public record ProductResponse(Long id, String name, String sku, String description, Long categoryId, String categoryName,
                                  Long supplierId, String supplierName, BigDecimal unitPrice, int quantity, int minimumStock, boolean active) {
        public static ProductResponse from(Product p) {
            Supplier sp = p.getSupplier();
            return new ProductResponse(p.getId(), p.getName(), p.getSku(), s(p.getDescription()), p.getCategory().getId(), p.getCategory().getName(),
                    sp == null ? null : sp.getId(), sp == null ? "" : sp.getName(), p.getUnitPrice(), p.getQuantity(), p.getMinimumStock(), p.isActive());
        }
    }

    public record TransactionResponse(Long id, Long transactionId, Long productId, String productName, String sku, String userName,
                                      TransactionType type, int quantity, int previousQuantity, int newQuantity, String note, LocalDateTime createdAt) {
        public static TransactionResponse from(InventoryTransaction t) {
            return new TransactionResponse(t.getId(), t.getId(), t.getProduct().getId(), t.getProduct().getName(), t.getProduct().getSku(),
                    t.getUser().getFullName(), t.getType(), t.getQuantity(), t.getPreviousQuantity(), t.getNewQuantity(), s(t.getNote()), t.getCreatedAt());
        }
    }

    public record MovementResponse(Long transactionId, Long productId, TransactionType type, int quantity,
                                   int previousQuantity, int newQuantity, LocalDateTime createdAt) {
        public static MovementResponse from(InventoryTransaction t) {
            return new MovementResponse(t.getId(), t.getProduct().getId(), t.getType(), t.getQuantity(),
                    t.getPreviousQuantity(), t.getNewQuantity(), t.getCreatedAt());
        }
    }

    public record DashboardResponse(long productCount, long totalUnits, long lowStockCount, long movementsLast7Days,
                                    List<ProductResponse> lowStock, List<TransactionResponse> recent) { }

    public record MovementSummaryRow(Long productId, String name, String sku, long stockIn, long stockOut, long adjustment, long transactions) { }
}
