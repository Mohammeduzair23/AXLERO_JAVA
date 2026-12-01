package com.axlero.dashboardbuilder.services;

import com.axlero.dashboardbuilder.dto.request.SalesRecordRequest;
import com.axlero.dashboardbuilder.entities.SalesImport;
import com.axlero.dashboardbuilder.entities.SalesRecord;
import com.axlero.dashboardbuilder.entities.Workspace;

final class SalesRecordMapper {

    private SalesRecordMapper() {
    }

    /** {@code salesImport} is null for records added through the direct endpoint. */
    static SalesRecord toEntity(Workspace workspace, SalesImport salesImport, SalesRecordRequest request) {
        SalesRecord record = new SalesRecord();
        record.setWorkspace(workspace);
        record.setSalesImport(salesImport);
        record.setRegion(request.region().trim());
        record.setProduct(request.product().trim());
        record.setAmount(request.amount());
        record.setQuantity(request.quantity());
        record.setSaleDate(request.saleDate());
        return record;
    }
}