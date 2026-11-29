package com.axlero.dashboardbuilder.services;

import com.axlero.dashboardbuilder.dto.response.DashboardResponse;
import com.axlero.dashboardbuilder.dto.response.MetricResponse;
import com.axlero.dashboardbuilder.dto.response.MetricPoint;
import com.axlero.dashboardbuilder.entities.WidgetConfig;
import com.axlero.dashboardbuilder.repositories.WidgetConfigRepository;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.util.WorkbookUtil;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class DashboardExportService {

	private final DashboardService dashboardService;
	private final WidgetService widgetService;
	private final WidgetConfigRepository widgetRepository;

	public byte[] exportDashboard(String email, UUID workspaceId, UUID dashboardId, LocalDate dateFrom,
			LocalDate dateTo) throws IOException {

		// Verify that the user can access this dashboard.
		DashboardResponse dashboard = dashboardService.get(email, workspaceId, dashboardId);

		// Retrieve all widgets in display order.
		List<WidgetConfig> widgets = widgetRepository.findByDashboardIdOrderByDisplayOrderAsc(dashboardId);

		// Create a new Excel workbook.
		try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {

			// Create dashboard information sheet.
			Sheet sheet = workbook.createSheet("Dashboard Info");

			Row titleRow = sheet.createRow(0);
			titleRow.createCell(0).setCellValue("Dashboard Name");
			titleRow.createCell(1).setCellValue(dashboard.name());

			Row descriptionRow = sheet.createRow(1);
			descriptionRow.createCell(0).setCellValue("Description");
			descriptionRow.createCell(1).setCellValue(dashboard.description() == null ? "" : dashboard.description());

			Row workspaceRow = sheet.createRow(2);
			workspaceRow.createCell(0).setCellValue("Workspace ID");
			workspaceRow.createCell(1).setCellValue(workspaceId.toString());
			// Create one Excel sheet for each widget.
			for (WidgetConfig widget : widgets) {

				String sheetName = WorkbookUtil.createSafeSheetName(widget.getTitle());

				// Excel sheet names must be unique.
				String baseName = sheetName.length() > 31 ? sheetName.substring(0, 31) : sheetName;

				sheetName = baseName;
				int count = 1;

				while (workbook.getSheet(sheetName) != null) {
					String suffix = "_" + count++;
					sheetName = baseName.substring(0, Math.min(baseName.length(), 31 - suffix.length())) + suffix;
				}

				Sheet widgetSheet = workbook.createSheet(sheetName);

				// Retrieve calculated data using existing authorization checks.
				MetricResponse metric = widgetService.getData(email, workspaceId, dashboardId, widget.getId(), dateFrom,
						dateTo);

				// Widget information.
				widgetSheet.createRow(0).createCell(0).setCellValue("Widget: " + widget.getTitle());

				widgetSheet.createRow(1).createCell(0).setCellValue("Metric: " + metric.metricField());

				widgetSheet.createRow(2).createCell(0).setCellValue("Aggregation: " + metric.aggregationType());

				widgetSheet.createRow(3).createCell(0)
						.setCellValue("Grouping: " + (metric.groupBy() == null ? "None" : metric.groupBy().toString()));

				// Column headings.
				Row header = widgetSheet.createRow(5);
				header.createCell(0).setCellValue("Label");
				header.createCell(1).setCellValue("Value");

				// Export metric results.
				int rowNumber = 6;

				for (MetricPoint point : metric.data()) {
					Row row = widgetSheet.createRow(rowNumber++);

					row.createCell(0).setCellValue(point.label());

					if (point.value() != null) {
						row.createCell(1).setCellValue(point.value().doubleValue());
					}
				}

				// Adjust column widths.
				widgetSheet.autoSizeColumn(0);
				widgetSheet.autoSizeColumn(1);
			}

			// Write the workbook into memory.
			workbook.write(output);

			return output.toByteArray();
		}
	}

}
