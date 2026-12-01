package com.axlero.dashboardbuilder.entities;

import com.axlero.dashboardbuilder.enums.SalesImportStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * One upload of sales data, sent in batches. It is what makes imports safe to repeat:
 * the content hash stops the same data being imported twice, and the batch counters let a
 * retry continue where the last attempt stopped without storing anything twice.
 */
@Entity
@Table(name = "sales_imports",
        uniqueConstraints = @UniqueConstraint(name = "uk_sales_import_content", columnNames = {"workspace_id", "content_hash"}))
@Getter
@Setter
@NoArgsConstructor
public class SalesImport {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workspace_id", nullable = false)
    private Workspace workspace;

    /** SHA-256 (hex) of the data, calculated by the client. Unique per workspace. */
    @Column(name = "content_hash", nullable = false, length = 64, updatable = false)
    private String contentHash;

    @Column(length = 255)
    private String fileName;

    @Column(nullable = false)
    private int totalRecords;

    @Column(nullable = false)
    private int totalBatches;

    @Column(nullable = false)
    private int receivedBatches;

    @Column(nullable = false)
    private int receivedRecords;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SalesImportStatus status = SalesImportStatus.IN_PROGRESS;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime completedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}