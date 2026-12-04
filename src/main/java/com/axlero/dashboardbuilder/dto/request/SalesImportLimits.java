package com.axlero.dashboardbuilder.dto.request;

/** Size limits for sales imports, in one place so the request DTOs and the service cannot drift apart. */
public final class SalesImportLimits {

    public static final int MAX_BATCH_SIZE = 1000;
    public static final int MAX_BATCHES = 100;
    public static final int MAX_RECORDS = MAX_BATCH_SIZE * MAX_BATCHES;

    private SalesImportLimits() {
    }
}