package com.axlero.dashboardbuilder.dto.request;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

/** The widget ids of one dashboard in their new order. */
public record WidgetOrderRequest(@NotNull List<UUID> widgetIds) {
}