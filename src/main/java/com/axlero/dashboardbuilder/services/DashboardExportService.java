package com.axlero.dashboardbuilder.services;

import com.axlero.dashboardbuilder.dto.request.MetricRequest;
import com.axlero.dashboardbuilder.dto.response.DashboardResponse;
import com.axlero.dashboardbuilder.dto.response.MetricPoint;
import com.axlero.dashboardbuilder.dto.response.MetricResponse;
import com.axlero.dashboardbuilder.entities.WidgetConfig;
import com.axlero.dashboardbuilder.enums.AggregationType;
import com.axlero.dashboardbuilder.exceptions.BadRequestException;
import com.axlero.dashboardbuilder.repositories.WidgetConfigRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.WorkbookUtil;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Builds an Excel file with one sheet of numbers per widget, for all dates or a date range.
 * <p>
 * Authorisation is checked once, through {@link DashboardService#get}; the widgets are then read by dashboard id
 * and their numbers come from {@link MetricQueryExecutor}, the same engine (and cache) the charts use.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DashboardExportService {

    private static final int MAX_SHEET_NAME_LENGTH = 31;
    private static final String INFO_SHEET = "Dashboard Info";
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm", Locale.ENGLISH);

    private final DashboardService dashboardService;
    private final WidgetConfigRepository widgetRepository;
    private final MetricQueryExecutor metricQueryExecutor;

    /** One read-only transaction, so every widget sheet comes from the same snapshot of the data. */
    @Transactional(readOnly = true)
    public byte[] exportDashboard(String email, UUID workspaceId, UUID dashboardId, LocalDate dateFrom,
                                  LocalDate dateTo) throws IOException {
        if (dateFrom != null && dateTo != null && dateFrom.isAfter(dateTo)) {
            throw new BadRequestException("dateFrom must not be after dateTo");
        }

        // Also proves the caller may see this dashboard: a member of the workspace, and the dashboard belongs to it.
        DashboardResponse dashboard = dashboardService.get(email, workspaceId, dashboardId);
        List<WidgetConfig> widgets = widgetRepository.findByDashboardIdOrderByDisplayOrderAsc(dashboardId);

        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Styles styles = Styles.create(workbook);
            writeInfoSheet(workbook, styles, dashboard, widgets.size(), dateFrom, dateTo);
            for (WidgetConfig widget : widgets) {
                MetricResponse metric = metricQueryExecutor.execute(workspaceId, new MetricRequest(
                        widget.getMetricField(), widget.getAggregationType(), widget.getGroupByField(), dateFrom, dateTo));
                writeWidgetSheet(workbook, styles, widget, metric);
            }
            workbook.write(output);
            log.info("Dashboard exported: id={} widgets={}", dashboardId, widgets.size());
            return output.toByteArray();
        }
    }

    private void writeInfoSheet(Workbook workbook, Styles styles, DashboardResponse dashboard, int widgetCount,
                                LocalDate dateFrom, LocalDate dateTo) {
        Sheet sheet = workbook.createSheet(INFO_SHEET);
        writeLabelled(sheet, styles, 0, "Dashboard", dashboard.name());
        writeLabelled(sheet, styles, 1, "Description", dashboard.description() == null ? "" : dashboard.description());
        writeLabelled(sheet, styles, 2, "Date range", describeRange(dateFrom, dateTo));
        writeLabelled(sheet, styles, 3, "Widgets", String.valueOf(widgetCount));
        writeLabelled(sheet, styles, 4, "Exported on", LocalDateTime.now().format(STAMP));
        // Fixed widths: autoSizeColumn needs Java's font support, which is missing on many servers and containers.
        sheet.setColumnWidth(0, 18 * 256);
        sheet.setColumnWidth(1, 44 * 256);
    }

    private void writeWidgetSheet(Workbook workbook, Styles styles, WidgetConfig widget, MetricResponse metric) {
        Sheet sheet = workbook.createSheet(uniqueSheetName(workbook, widget.getTitle()));
        String calculation = calculation(metric.aggregationType()) + " of " + words(metric.metricField()).toLowerCase(Locale.ENGLISH);
        String grouping = metric.groupBy() == null ? "None" : words(metric.groupBy());

        writeLabelled(sheet, styles, 0, "Widget", widget.getTitle());
        writeLabelled(sheet, styles, 1, "Calculation", calculation);
        writeLabelled(sheet, styles, 2, "Group by", grouping);

        Row header = sheet.createRow(4);
        header.createCell(0).setCellValue(metric.groupBy() == null ? "Overall" : grouping);
        header.createCell(1).setCellValue(calculation);
        header.getCell(0).setCellStyle(styles.bold());
        header.getCell(1).setCellStyle(styles.bold());

        int rowNumber = 5;
        for (MetricPoint point : metric.data()) {
            Row row = sheet.createRow(rowNumber++);
            row.createCell(0).setCellValue(point.label());
            if (point.value() != null) {
                row.createCell(1).setCellValue(point.value().doubleValue());
                row.getCell(1).setCellStyle(styles.number());
            }
        }
        sheet.setColumnWidth(0, 30 * 256);
        sheet.setColumnWidth(1, 30 * 256);
    }

    private static void writeLabelled(Sheet sheet, Styles styles, int rowIndex, String label, String value) {
        Row row = sheet.createRow(rowIndex);
        row.createCell(0).setCellValue(label);
        row.getCell(0).setCellStyle(styles.bold());
        row.createCell(1).setCellValue(value);
    }

    /** Excel allows 31 characters and no [ ] : * ? / \ in a sheet name, and names must differ (ignoring case). */
    static String uniqueSheetName(Workbook workbook, String title) {
        String base = WorkbookUtil.createSafeSheetName(title);
        String name = base;
        int count = 1;
        while (workbook.getSheet(name) != null) {
            String suffix = "_" + count++;
            name = base.substring(0, Math.min(base.length(), MAX_SHEET_NAME_LENGTH - suffix.length())) + suffix;
        }
        return name;
    }

    private static String describeRange(LocalDate from, LocalDate to) {
        if (from == null && to == null) return "All dates";
        if (from == null) return "Up to " + to;
        if (to == null) return "From " + from;
        return from + " to " + to;
    }

    private static String calculation(AggregationType type) {
        return switch (type) {
            case SUM -> "Sum";
            case COUNT -> "Count";
            case AVG -> "Average";
            case MIN -> "Minimum";
            case MAX -> "Maximum";
        };
    }

    /** SALE_DATE -> "Sale date". */
    private static String words(Enum<?> value) {
        String text = value.name().toLowerCase(Locale.ENGLISH).replace('_', ' ');
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    private record Styles(CellStyle bold, CellStyle number) {
        static Styles create(Workbook workbook) {
            Font boldFont = workbook.createFont();
            boldFont.setBold(true);
            CellStyle bold = workbook.createCellStyle();
            bold.setFont(boldFont);
            CellStyle number = workbook.createCellStyle();
            number.setDataFormat(workbook.createDataFormat().getFormat("#,##0.00"));
            return new Styles(bold, number);
        }
    }
}