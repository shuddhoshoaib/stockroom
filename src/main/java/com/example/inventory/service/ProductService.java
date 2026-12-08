package com.example.inventory.service;

import com.example.inventory.dto.Requests.ProductRequest;
import com.example.inventory.dto.Responses.ProductResponse;
import com.example.inventory.entity.Category;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.Supplier;
import com.example.inventory.entity.UserAccount;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.exception.ApiException;
import com.example.inventory.repository.CategoryRepository;
import com.example.inventory.repository.ProductRepository;
import com.example.inventory.repository.SupplierRepository;
import com.example.inventory.repository.TransactionRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProductService {
    private final ProductRepository products;
    private final CategoryRepository categories;
    private final SupplierRepository suppliers;
    private final TransactionRepository transactions;

    public ProductService(ProductRepository products, CategoryRepository categories, SupplierRepository suppliers, TransactionRepository transactions) {
        this.products = products;
        this.categories = categories;
        this.suppliers = suppliers;
        this.transactions = transactions;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> list(String q, Long categoryId, boolean low, Boolean active) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        return products.findAll().stream()
                .filter(p -> active == null || p.isActive() == active)
                .filter(p -> categoryId == null || p.getCategory().getId().equals(categoryId))
                .filter(p -> !low || p.isLowStock())
                .filter(p -> needle.isEmpty() || haystack(p).contains(needle))
                .sorted(Comparator.comparing((Product p) -> p.getName().toLowerCase()))
                .map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse get(Long id) { return ProductResponse.from(find(id)); }

    public ProductResponse create(ProductRequest r, UserAccount user) {
        Category category = requireCategory(r.categoryId());
        Supplier supplier = r.supplierId() == null ? null : requireSupplier(r.supplierId());
        String sku = r.sku().trim();
        ensureSkuFree(sku, null);
        Product p = new Product(r.name().trim(), sku, clean(r.description()), category, supplier, money(r.unitPrice()), orZero(r.minimumStock()));
        int opening = orZero(r.quantity());
        if (opening > 0) p.increaseStock(opening);
        products.save(p);
        if (opening > 0) transactions.save(new InventoryTransaction(p, user, TransactionType.STOCK_IN, opening, 0, opening, "Opening stock"));
        return ProductResponse.from(p);
    }

    /** Quantity is deliberately not editable here; stock only changes through /api/inventory. */
    public ProductResponse update(Long id, ProductRequest r, boolean isAdmin) {
        Product p = find(id);
        Category category = requireCategory(r.categoryId());
        Supplier supplier = r.supplierId() == null ? null : requireSupplier(r.supplierId());
        String sku = r.sku().trim();
        ensureSkuFree(sku, id);
        p.setName(r.name().trim());
        p.setSku(sku);
        p.setDescription(clean(r.description()));
        p.setCategory(category);
        p.setSupplier(supplier);
        p.setUnitPrice(money(r.unitPrice()));
        p.setMinimumStock(orZero(r.minimumStock()));
        if (isAdmin && r.active() != null) p.setActive(r.active());
        return ProductResponse.from(products.save(p));
    }

    /** Products with history are deactivated, never physically deleted. */
    public void delete(Long id) {
        Product p = find(id);
        if (transactions.existsByProductId(id)) { p.deactivate(); products.save(p); }
        else products.delete(p);
    }

    private Product find(Long id) { return products.findById(id).orElseThrow(() -> ApiException.notFound("Product not found.")); }

    private Category requireCategory(Long id) {
        return categories.findById(id).filter(Category::isActive).orElseThrow(() -> ApiException.invalid("categoryId", "Choose an active category"));
    }

    private Supplier requireSupplier(Long id) {
        return suppliers.findById(id).filter(Supplier::isActive).orElseThrow(() -> ApiException.invalid("supplierId", "Choose an active supplier"));
    }

    private void ensureSkuFree(String sku, Long selfId) {
        products.findBySkuIgnoreCase(sku).filter(other -> !other.getId().equals(selfId)).ifPresent(other -> {
            throw ApiException.conflict("That SKU already belongs to another product.", Map.of("sku", "SKU already in use"));
        });
    }

    private static String haystack(Product p) {
        return (p.getName() + " " + p.getSku() + " " + (p.getDescription() == null ? "" : p.getDescription()) + " " + p.getCategory().getName()
                + " " + (p.getSupplier() == null ? "" : p.getSupplier().getName())).toLowerCase();
    }

    private static int orZero(Integer v) { return v == null ? 0 : v; }
    private static BigDecimal money(BigDecimal v) { return v.setScale(2, RoundingMode.HALF_UP); }
    private static String clean(String s) { return s == null ? "" : s.trim(); }
}
