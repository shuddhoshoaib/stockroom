package com.example.inventory.controller;

import com.example.inventory.dto.Responses.DashboardResponse;
import com.example.inventory.service.ReportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final ReportService reports;

    public DashboardController(ReportService reports) { this.reports = reports; }

    @GetMapping
    public DashboardResponse dashboard() { return reports.dashboard(); }
}
