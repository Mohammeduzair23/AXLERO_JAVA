package com.axlero.dashboardbuilder.dto.response;

import com.axlero.dashboardbuilder.enums.SalesImportStatus;

import java.time.LocalDateTime;
import java.util.UUID;

/** Where an import stands. {@code receivedBatches} is the number of the next batch to send. */
public record SalesImportProgressResponse(UUID id, SalesImportStatus status, int totalRecords, int totalBatches,
                                          int receivedBatches, int receivedRecords,
                                          LocalDateTime createdAt, LocalDateTime completedAt) {
}