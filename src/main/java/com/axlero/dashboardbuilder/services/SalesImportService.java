package com.axlero.dashboardbuilder.services;

import com.axlero.dashboardbuilder.config.CacheConfig;
import com.axlero.dashboardbuilder.dto.request.SalesBulkRequest;
import com.axlero.dashboardbuilder.dto.request.SalesImportLimits;
import com.axlero.dashboardbuilder.dto.request.StartSalesImportRequest;
import com.axlero.dashboardbuilder.dto.response.SalesImportProgressResponse;
import com.axlero.dashboardbuilder.entities.SalesImport;
import com.axlero.dashboardbuilder.entities.SalesRecord;
import com.axlero.dashboardbuilder.entities.WorkspaceMember;
import com.axlero.dashboardbuilder.enums.SalesImportStatus;
import com.axlero.dashboardbuilder.enums.WorkspaceRole;
import com.axlero.dashboardbuilder.exceptions.BadRequestException;
import com.axlero.dashboardbuilder.exceptions.DuplicateResourceException;
import com.axlero.dashboardbuilder.exceptions.ResourceNotFoundException;
import com.axlero.dashboardbuilder.repositories.SalesImportRepository;
import com.axlero.dashboardbuilder.repositories.SalesRecordRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * Safe, repeatable sales imports.
 * <ul>
 *   <li>{@link #start}: registers the data by its content hash. The same data cannot be imported twice;
 *       half-finished data resumes instead of starting again.</li>
 *   <li>{@link #receiveBatch}: stores one numbered batch. Batches arrive in order, and sending a batch
 *       again (a retry, a double click) stores nothing a second time.</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SalesImportService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);

    private final SalesImportRepository importRepository;
    private final SalesRecordRepository recordRepository;
    private final WorkspaceAccessService access;

    @Transactional
    public SalesImportProgressResponse start(String email, UUID workspaceId, StartSalesImportRequest request) {
        WorkspaceMember member = access.requireRole(workspaceId, email, WorkspaceRole.EDITOR);
        if (request.totalBatches() != batchesNeeded(request.totalRecords())) {
            throw new BadRequestException("totalBatches does not match totalRecords");
        }

        Optional<SalesImport> existing = importRepository.findByWorkspaceIdAndContentHash(workspaceId, request.contentHash());
        if (existing.isPresent()) {
            SalesImport found = existing.get();
            if (found.getStatus() == SalesImportStatus.COMPLETED) {
                log.warn("Duplicate import rejected: workspace={} import={}", workspaceId, found.getId());
                throw new DuplicateResourceException("These sales records were already imported on %s (%d records)."
                        .formatted(found.getCompletedAt().format(DAY), found.getTotalRecords()));
            }
            if (found.getTotalRecords() != request.totalRecords()) {
                throw new BadRequestException("The totals do not match the import that is already in progress");
            }
            log.info("Import resumed: id={} receivedBatches={}", found.getId(), found.getReceivedBatches());
            return toResponse(found);
        }

        SalesImport created = new SalesImport();
        created.setWorkspace(member.getWorkspace());
        created.setContentHash(request.contentHash());
        created.setFileName(request.fileName());
        created.setTotalRecords(request.totalRecords());
        created.setTotalBatches(request.totalBatches());
        importRepository.save(created);
        log.info("Import started: id={} workspace={} records={}", created.getId(), workspaceId, created.getTotalRecords());
        return toResponse(created);
    }

    /** Evicts the metrics cache because new data makes cached numbers stale. */
    @CacheEvict(cacheNames = CacheConfig.METRICS_CACHE, allEntries = true)
    @Transactional
    public SalesImportProgressResponse receiveBatch(String email, UUID workspaceId, UUID importId, int batchNumber,
                                                    SalesBulkRequest request) {
        WorkspaceMember member = access.requireRole(workspaceId, email, WorkspaceRole.EDITOR);
        SalesImport salesImport = importRepository.findForUpdate(importId, workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Sales import", importId));

        if (batchNumber < 0 || batchNumber >= salesImport.getTotalBatches()) {
            throw new BadRequestException("Batch number must be between 0 and " + (salesImport.getTotalBatches() - 1));
        }
        // Already stored (a retry after a lost response, or a double click): acknowledge it, store nothing.
        if (salesImport.getStatus() == SalesImportStatus.COMPLETED || batchNumber < salesImport.getReceivedBatches()) {
            log.info("Import batch repeated, nothing stored: id={} batch={}", importId, batchNumber);
            return toResponse(salesImport);
        }
        if (batchNumber != salesImport.getReceivedBatches()) {
            throw new BadRequestException("Send the batches in order: batch " + salesImport.getReceivedBatches() + " is next");
        }

        int receivedAfter = salesImport.getReceivedRecords() + request.records().size();
        boolean last = batchNumber == salesImport.getTotalBatches() - 1;
        if (last ? receivedAfter != salesImport.getTotalRecords() : receivedAfter >= salesImport.getTotalRecords()) {
            throw new BadRequestException("The batch sizes do not add up to the announced " + salesImport.getTotalRecords() + " records");
        }

        List<SalesRecord> records = request.records().stream()
                .map(r -> SalesRecordMapper.toEntity(member.getWorkspace(), salesImport, r))
                .toList();
        recordRepository.saveAll(records);

        salesImport.setReceivedBatches(batchNumber + 1);
        salesImport.setReceivedRecords(receivedAfter);
        if (last) {
            salesImport.setStatus(SalesImportStatus.COMPLETED);
            salesImport.setCompletedAt(LocalDateTime.now());
            log.info("Import completed: id={} records={}", importId, receivedAfter);
        } else {
            log.debug("Import batch stored: id={} batch={} records={}", importId, batchNumber, records.size());
        }
        return toResponse(salesImport);
    }

    private static int batchesNeeded(int totalRecords) {
        return (totalRecords + SalesImportLimits.MAX_BATCH_SIZE - 1) / SalesImportLimits.MAX_BATCH_SIZE;
    }

    private static SalesImportProgressResponse toResponse(SalesImport i) {
        return new SalesImportProgressResponse(i.getId(), i.getStatus(), i.getTotalRecords(), i.getTotalBatches(),
                i.getReceivedBatches(), i.getReceivedRecords(), i.getCreatedAt(), i.getCompletedAt());
    }
}