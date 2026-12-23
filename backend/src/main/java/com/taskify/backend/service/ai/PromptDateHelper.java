package com.taskify.backend.service.ai;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.TextStyle;
import java.util.Locale;

public final class PromptDateHelper {

    public static final int LOOKAHEAD_DAYS = 14;
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ISO_LOCAL_DATE;

    private PromptDateHelper() {
    }

    public static ZonedDateTime resolveReferenceDateTime(String currentDateTime, String timeZone) {
        ZoneId zoneId = resolveZoneId(timeZone);

        if (currentDateTime != null && !currentDateTime.isBlank()) {
            String trimmed = currentDateTime.trim();
            try {
                return OffsetDateTime.parse(trimmed).atZoneSameInstant(zoneId);
            } catch (DateTimeParseException ignored) {
                // Fall through to LocalDateTime parsing
            }
            try {
                return LocalDateTime.parse(trimmed).atZone(zoneId);
            } catch (DateTimeParseException ignored) {
                // Fall through to server clock in resolved timezone
            }
        }

        return ZonedDateTime.now(zoneId);
    }

    public static ZoneId resolveZoneId(String timeZone) {
        if (timeZone != null && !timeZone.isBlank()) {
            try {
                return ZoneId.of(timeZone.trim());
            } catch (Exception ignored) {
                // Fall back to system default
            }
        }
        return ZoneId.systemDefault();
    }

    public static String buildCalendarLookup(ZonedDateTime reference) {
        LocalDate start = reference.toLocalDate();
        StringBuilder sb = new StringBuilder();

        for (int i = 0; i < LOOKAHEAD_DAYS; i++) {
            LocalDate date = start.plusDays(i);
            String weekday = date.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
            sb.append("- ")
                .append(date.format(DATE_FORMAT))
                .append(" (")
                .append(weekday)
                .append(")");
            if (i == 0) {
                sb.append(" [Today]");
            } else if (i == 1) {
                sb.append(" [Tomorrow]");
            }
            if (i < LOOKAHEAD_DAYS - 1) {
                sb.append('\n');
            }
        }

        return sb.toString();
    }
}
