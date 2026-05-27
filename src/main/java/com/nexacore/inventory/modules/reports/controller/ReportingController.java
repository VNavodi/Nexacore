package com.nexacore.inventory.modules.reports.controller;

import com.nexacore.inventory.modules.reports.dto.DashboardResponse;
import com.nexacore.inventory.modules.reports.dto.SalesReportResponse;
import com.nexacore.inventory.modules.reports.dto.SearchResult;
import com.nexacore.inventory.modules.reports.dto.StockReportRow;
import com.nexacore.inventory.modules.reports.service.ReportingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/reporting")
@RequiredArgsConstructor
public class ReportingController {

    private final ReportingService reportingService;

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardResponse> getDashboard() {
        return ResponseEntity.ok(reportingService.getDashboard());
    }

    /** Both dates are included. */
    @GetMapping("/sales")
    public ResponseEntity<SalesReportResponse> getSalesReport(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return ResponseEntity.ok(reportingService.getSalesReport(from, to));
    }

    @GetMapping("/stock")
    public ResponseEntity<List<StockReportRow>> getStockReport() {
        return ResponseEntity.ok(reportingService.getStockReport());
    }

    @GetMapping("/search")
    public ResponseEntity<List<SearchResult>> search(@RequestParam String q) {
        return ResponseEntity.ok(reportingService.search(q));
    }
}
