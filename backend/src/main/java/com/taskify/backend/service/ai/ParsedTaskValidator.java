package com.taskify.backend.service.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.exception.AiServiceException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class ParsedTaskValidator {

    private static final int MAX_TITLE_LENGTH = 200;
    private static final int MAX_DESCRIPTION_LENGTH = 150;
    private static final int MAX_CATEGORY_LENGTH = 50;

    private static final DateTimeFormatter STRICT_DATE = DateTimeFormatter.ofPattern("uuuu-MM-dd")
        .withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter STRICT_TIME = DateTimeFormatter.ofPattern("HH:mm")
        .withResolverStyle(ResolverStyle.STRICT);

    private final ObjectMapper objectMapper;

    public ParsedTaskValidator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ParsedTaskResponse validateAndNormalize(
        String rawJson,
        ZonedDateTime referenceDateTime,
        List<String> allowedCategories
    ) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned an empty response."
            );
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawJson);
        } catch (JsonProcessingException ex) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned invalid JSON.",
                ex
            );
        }

        if (root == null || !root.isObject()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned an unexpected response format."
            );
        }

        String title = readNullableText(root, "title");
        if (title == null) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI response did not include a task title."
            );
        }
        title = truncate(title, MAX_TITLE_LENGTH);

        String description = truncateDescription(readNullableText(root, "description"), MAX_DESCRIPTION_LENGTH);
        String category = normalizeCategory(readNullableText(root, "category"), allowedCategories);
        boolean important = root.has("important") && root.get("important").isBoolean()
            && root.get("important").asBoolean();

        LocalDate dueDate = parseStrictDate(readNullableText(root, "dueDate"));
        LocalTime dueTime = parseStrictTime(readNullableText(root, "dueTime"));

        // If a time is given without a date, use today, or tomorrow if that time has already passed.
        if (dueDate == null && dueTime != null && referenceDateTime != null) {
            LocalDate today = referenceDateTime.toLocalDate();
            LocalTime currentMinute = referenceDateTime.toLocalTime().truncatedTo(ChronoUnit.MINUTES);
            boolean hasPassed = !dueTime.isAfter(currentMinute);
            dueDate = hasPassed ? today.plusDays(1) : today;
        }

        return new ParsedTaskResponse(
            title,
            description,
            category,
            important,
            dueDate != null ? dueDate.format(DateTimeFormatter.ISO_LOCAL_DATE) : null,
            dueTime != null ? dueTime.format(DateTimeFormatter.ofPattern("HH:mm")) : null
        );
    }

    private String readNullableText(JsonNode root, String field) {
        JsonNode node = root.get(field);
        if (node == null || node.isNull() || !node.isTextual()) {
            return null;
        }
        String value = node.asText().trim();
        if (value.isEmpty() || "null".equalsIgnoreCase(value)) {
            return null;
        }
        return value;
    }

    private String normalizeCategory(String rawCategory, List<String> allowedCategories) {
        if (rawCategory == null) {
            return null;
        }
        if (allowedCategories != null) {
            for (String candidate : allowedCategories) {
                if (candidate != null && !candidate.isBlank()
                    && candidate.trim().equalsIgnoreCase(rawCategory)) {
                    return truncate(candidate.trim(), MAX_CATEGORY_LENGTH);
                }
            }
        }
        return truncate(rawCategory, MAX_CATEGORY_LENGTH);
    }

    private LocalDate parseStrictDate(String rawDate) {
        if (rawDate == null) {
            return null;
        }
        try {
            return LocalDate.parse(rawDate, STRICT_DATE);
        } catch (DateTimeParseException ex) {
            return null;
        }
    }

    private LocalTime parseStrictTime(String rawTime) {
        if (rawTime == null) {
            return null;
        }
        try {
            return LocalTime.parse(rawTime, STRICT_TIME);
        } catch (DateTimeParseException ex) {
            return null;
        }
    }

    private String truncate(String value, int maxLength) {
        return value.length() > maxLength ? value.substring(0, maxLength).trim() : value;
    }

    private String truncateDescription(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String collapsed = value.replaceAll("\\s+", " ").trim();
        if (collapsed.isEmpty()) {
            return null;
        }
        if (collapsed.length() <= maxLength) {
            return collapsed;
        }
        int lastSpace = collapsed.lastIndexOf(' ', maxLength);
        String cut = lastSpace > maxLength / 2
            ? collapsed.substring(0, lastSpace)
            : collapsed.substring(0, maxLength);
        return cut.trim();
    }
}
