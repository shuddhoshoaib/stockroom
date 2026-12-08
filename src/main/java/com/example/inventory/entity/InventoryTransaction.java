package com.example.inventory.entity;

import com.example.inventory.enums.TransactionType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/** Immutable audit record of one stock movement: there are getters and no setters. */
@Entity
@Table(name = "inventory_transactions")
public class InventoryTransaction extends BaseEntity {
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", updatable = false)
    private Product product;
    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", updatable = false)
    private UserAccount user;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 20)
    private TransactionType type;
    @Column(nullable = false, updatable = false)
    private int quantity;
    @Column(nullable = false, updatable = false)
    private int previousQuantity;
    @Column(nullable = false, updatable = false)
    private int newQuantity;
    @Column(length = 500, updatable = false)
    private String note;
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    protected InventoryTransaction() { }

    public InventoryTransaction(Product product, UserAccount user, TransactionType type, int quantity,
                                int previousQuantity, int newQuantity, String note) {
        this.product = product;
        this.user = user;
        this.type = type;
        this.quantity = quantity;
        this.previousQuantity = previousQuantity;
        this.newQuantity = newQuantity;
        this.note = note;
    }

    public Product getProduct() { return product; }
    public UserAccount getUser() { return user; }
    public TransactionType getType() { return type; }
    public int getQuantity() { return quantity; }
    public int getPreviousQuantity() { return previousQuantity; }
    public int getNewQuantity() { return newQuantity; }
    public String getNote() { return note; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
