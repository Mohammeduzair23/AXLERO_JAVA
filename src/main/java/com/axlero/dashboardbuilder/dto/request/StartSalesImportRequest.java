package com.axlero.dashboardbuilder.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record StartSalesImportRequest(
        @NotBlank @Pattern(regexp = "^[0-9a-f]{64}$", message = "must be a SHA-256 hash in lowercase hex") String contentHash,
        @Size(max = 255) String fileName,
        @NotNull @Positive @Max(SalesImportLimits.MAX_RECORDS) Integer totalRecords,
        @NotNull @Positive @Max(SalesImportLimits.MAX_BATCHES) Integer totalBatches
) {
}