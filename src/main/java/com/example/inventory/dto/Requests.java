package com.example.inventory.dto;

import com.example.inventory.enums.Role;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** Request bodies. Entities are never accepted directly from clients. */
public final class Requests {
    private Requests() { }

    public record LoginRequest(String email, String password) { }

    public record ProductRequest(
            @NotBlank(message = "Name is required") @Size(max = 150, message = "Use 150 characters or fewer") String name,
            @NotBlank(message = "SKU is required") @Size(max = 64, message = "Use 64 characters or fewer") String sku,
            @Size(max = 1000, message = "Use 1000 characters or fewer") String description,
            @NotNull(message = "Choose a category") Long categoryId,
            Long supplierId,
            @NotNull(message = "Enter a price of 0 or more") @DecimalMin(value = "0", message = "Enter a price of 0 or more") BigDecimal unitPrice,
            @Min(value = 0, message = "Enter a whole number, 0 or more") Integer minimumStock,
            @Min(value = 0, message = "Enter a whole number, 0 or more") Integer quantity,
            Boolean active) { }

    public record CategoryRequest(
            @NotBlank(message = "Name is required") @Size(max = 120, message = "Use 120 characters or fewer") String name,
            @Size(max = 500, message = "Use 500 characters or fewer") String description,
            Boolean active) { }

    public record SupplierRequest(
            @NotBlank(message = "Name is required") @Size(max = 150, message = "Use 150 characters or fewer") String name,
            @Size(max = 50, message = "Use 50 characters or fewer") String phone,
            @Email(message = "Enter a valid email address") @Size(max = 190) String email,
            @Size(max = 300, message = "Use 300 characters or fewer") String address,
            Boolean active) { }

    public record UserRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") @Size(max = 190) String email,
            @NotNull(message = "Choose a role") Role role,
            String password,
            Boolean active) { }

    /** For stock-in/out send "quantity"; for an adjustment send "newQuantity" (the counted total). */
    public record StockMovementRequest(Long productId, Integer quantity, Integer newQuantity, String note) { }
}
