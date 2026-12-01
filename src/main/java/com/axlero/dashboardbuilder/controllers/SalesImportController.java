package com.axlero.dashboardbuilder.controllers;

import com.axlero.dashboardbuilder.dto.request.SalesBulkRequest;
import com.axlero.dashboardbuilder.dto.request.StartSalesImportRequest;
import com.axlero.dashboardbuilder.dto.response.SalesImportProgressResponse;
import com.axlero.dashboardbuilder.services.SalesImportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/workspaces/{workspaceId}/sales/imports")
@RequiredArgsConstructor
public class SalesImportController {

    private final SalesImportService salesImportService;

    /** Starts an import, or resumes a half-finished one with the same content. 409 if it was already imported. */
    @PostMapping
    public SalesImportProgressResponse start(@AuthenticationPrincipal UserDetails principal, @PathVariable UUID workspaceId,
                                             @Valid @RequestBody StartSalesImportRequest request) {
        return salesImportService.start(principal.getUsername(), workspaceId, request);
    }

    /** PUT because sending the same numbered batch again has the same effect as sending it once. */
    @PutMapping("/{importId}/batches/{batchNumber}")
    public SalesImportProgressResponse receiveBatch(@AuthenticationPrincipal UserDetails principal,
                                                    @PathVariable UUID workspaceId, @PathVariable UUID importId,
                                                    @PathVariable int batchNumber,
                                                    @Valid @RequestBody SalesBulkRequest request) {
        return salesImportService.receiveBatch(principal.getUsername(), workspaceId, importId, batchNumber, request);
    }
}