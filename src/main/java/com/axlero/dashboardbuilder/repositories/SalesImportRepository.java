package com.axlero.dashboardbuilder.repositories;

import com.axlero.dashboardbuilder.entities.SalesImport;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface SalesImportRepository extends JpaRepository<SalesImport, UUID> {

    Optional<SalesImport> findByWorkspaceIdAndContentHash(UUID workspaceId, String contentHash);

    /** Locks the row, so two requests for the same import (a double click, a retry) run one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from SalesImport i where i.id = :id and i.workspace.id = :workspaceId")
    Optional<SalesImport> findForUpdate(@Param("id") UUID id, @Param("workspaceId") UUID workspaceId);
}