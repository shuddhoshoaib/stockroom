package com.example.inventory.controller;

import com.example.inventory.dto.Responses.MovementSummaryRow;
import com.example.inventory.dto.Responses.ProductResponse;
import com.example.inventory.service.ReportService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) { this.reports = reports; }

    @GetMapping("/low-stock")
    public List<ProductResponse> lowStock() { return reports.lowStock(); }

    /** ADMIN only (enforced in SecurityConfig). */
    @GetMapping("/movement-summary")
    public List<MovementSummaryRow> movementSummary(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reports.movementSummary(from, to);
    }
}
