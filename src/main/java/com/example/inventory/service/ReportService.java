package com.example.inventory.service;

import com.example.inventory.dto.Responses.DashboardResponse;
import com.example.inventory.dto.Responses.MovementSummaryRow;
import com.example.inventory.dto.Responses.ProductResponse;
import com.example.inventory.dto.Responses.TransactionResponse;
import com.example.inventory.entity.InventoryTransaction;
import com.example.inventory.entity.Product;
import com.example.inventory.enums.TransactionType;
import com.example.inventory.repository.ProductRepository;
import com.example.inventory.repository.TransactionRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** All dashboard and report figures are computed here, never in the browser. */
@Service
@Transactional(readOnly = true)
public class ReportService {
    private final ProductRepository products;
    private final TransactionRepository transactions;

    public ReportService(ProductRepository products, TransactionRepository transactions) {
        this.products = products;
        this.transactions = transactions;
    }

    public List<ProductResponse> lowStock() {
        return products.findAll().stream().filter(p -> p.isActive() && p.isLowStock())
                .sorted(Comparator.comparingDouble((Product p) -> (double) p.getQuantity() / Math.max(p.getMinimumStock(), 1))
                        .thenComparing(p -> p.getName().toLowerCase()))
                .map(ProductResponse::from).toList();
    }

    public DashboardResponse dashboard() {
        List<Product> active = products.findAll().stream().filter(Product::isActive).toList();
        List<ProductResponse> low = lowStock();
        return new DashboardResponse(active.size(), active.stream().mapToLong(Product::getQuantity).sum(), low.size(),
                transactions.countByCreatedAtAfter(LocalDateTime.now().minusDays(7)),
                low.stream().limit(6).toList(),
                transactions.findTop7ByOrderByCreatedAtDescIdDesc().stream().map(TransactionResponse::from).toList());
    }

    public List<MovementSummaryRow> movementSummary(LocalDate from, LocalDate to) {
        LocalDateTime start = from == null ? null : from.atStartOfDay();
        LocalDateTime end = to == null ? null : to.plusDays(1).atStartOfDay();
        Map<Long, long[]> totals = new LinkedHashMap<>();   // [in, out, adjustment net, count]
        Map<Long, Product> byId = new LinkedHashMap<>();
        for (InventoryTransaction t : transactions.findAll()) {
            if ((start != null && t.getCreatedAt().isBefore(start)) || (end != null && !t.getCreatedAt().isBefore(end))) continue;
            long[] row = totals.computeIfAbsent(t.getProduct().getId(), k -> new long[4]);
            byId.put(t.getProduct().getId(), t.getProduct());
            if (t.getType() == TransactionType.STOCK_IN) row[0] += t.getQuantity();
            else if (t.getType() == TransactionType.STOCK_OUT) row[1] += t.getQuantity();
            else row[2] += t.getNewQuantity() - t.getPreviousQuantity();
            row[3]++;
        }
        return totals.entrySet().stream()
                .map(e -> new MovementSummaryRow(e.getKey(), byId.get(e.getKey()).getName(), byId.get(e.getKey()).getSku(),
                        e.getValue()[0], e.getValue()[1], e.getValue()[2], e.getValue()[3]))
                .sorted(Comparator.comparingLong(MovementSummaryRow::transactions).reversed()).toList();
    }
}
