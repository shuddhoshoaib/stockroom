package com.example.inventory.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "products")
public class Product extends Deactivatable {
    @Column(nullable = false, length = 150)
    private String name;
    @Column(nullable = false, unique = true, length = 64)
    private String sku;
    @Column(length = 1000)
    private String description;
    @ManyToOne(optional = false)
    @JoinColumn(name = "category_id")
    private Category category;
    @ManyToOne
    @JoinColumn(name = "supplier_id")
    private Supplier supplier;
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;
    /** ENCAPSULATION: private, and only changed through the methods below. Never negative. */
    @Column(nullable = false)
    private int quantity;
    @Column(nullable = false)
    private int minimumStock;

    protected Product() { }

    public Product(String name, String sku, String description, Category category, Supplier supplier,
                   BigDecimal unitPrice, int minimumStock) {
        this.name = name;
        this.sku = sku;
        this.description = description;
        this.category = category;
        this.supplier = supplier;
        this.unitPrice = unitPrice;
        this.minimumStock = minimumStock;
    }

    public void increaseStock(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Amount must be greater than zero");
        this.quantity += amount;
    }

    public void decreaseStock(int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Amount must be greater than zero");
        if (amount > quantity) throw new IllegalStateException("Cannot remove " + amount + " units; only " + quantity + " on hand");
        this.quantity -= amount;
    }

    /** Used by stock adjustments: sets the counted quantity. */
    public void adjustTo(int counted) {
        if (counted < 0) throw new IllegalArgumentException("Quantity cannot be negative");
        this.quantity = counted;
    }

    public boolean isLowStock() { return quantity <= minimumStock; }

    public int getQuantity() { return quantity; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }
    public Supplier getSupplier() { return supplier; }
    public void setSupplier(Supplier supplier) { this.supplier = supplier; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public int getMinimumStock() { return minimumStock; }
    public void setMinimumStock(int minimumStock) { this.minimumStock = minimumStock; }

    @Override public String displayName() { return name + " (" + sku + ")"; }
}
