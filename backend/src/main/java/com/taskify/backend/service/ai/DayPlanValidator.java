package com.taskify.backend.service.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.PlanDayItemResponse;
import com.taskify.backend.exception.AiServiceException;
import com.taskify.backend.model.Task;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class DayPlanValidator {

    public static final int MAX_REASON_LENGTH = 140;
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final ObjectMapper objectMapper;

    public DayPlanValidator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public List<PlanDayItemResponse> validateAndEnrich(
        String rawJson,
        List<Task> candidates,
        ZonedDateTime reference
    ) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned an empty day plan."
            );
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawJson);
        } catch (JsonProcessingException ex) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned invalid JSON for day plan.",
                ex
            );
        }

        JsonNode itemsNode = root != null && root.isObject() ? root.get("items") : null;
        if (itemsNode == null || !itemsNode.isArray()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI response did not contain a plan items list."
            );
        }

        Map<Long, Task> byId = candidates.stream()
            .filter(t -> t.getId() != null)
            .collect(Collectors.toMap(Task::getId, Function.identity(), (a, b) -> a));

        Set<Long> seenIds = new HashSet<>();
        List<PlanDayItemResponse> result = new ArrayList<>();

        for (JsonNode item : itemsNode) {
            if (item == null || !item.isObject()) {
                continue;
            }
            Long taskId = readTaskId(item.get("taskId"));
            if (taskId == null || !byId.containsKey(taskId) || !seenIds.add(taskId)) {
                continue;
            }

            Task task = byId.get(taskId);
            String reason = cleanReason(item.get("reason"));
            boolean overdue = isTaskOverdue(task, reference);

            result.add(new PlanDayItemResponse(
                task.getId(),
                task.getTitle(),
                task.getCategory(),
                Boolean.TRUE.equals(task.getImportant()),
                task.getDueDate() != null ? task.getDueDate().format(DATE_FORMAT) : null,
                task.getDueTime() != null ? task.getDueTime().format(TIME_FORMAT) : null,
                overdue,
                reason
            ));
        }

        if (result.isEmpty()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI did not return any valid tasks from your list."
            );
        }

        return result;
    }

    static boolean isTaskOverdue(Task task, ZonedDateTime reference) {
        if (task.getDueDate() == null || "Completed".equals(task.getStatus())) {
            return false;
        }
        LocalDate today = reference.toLocalDate();
        if (task.getDueDate().isBefore(today)) {
            return true;
        }
        if (task.getDueDate().isEqual(today)) {
            LocalTime dueTime = task.getDueTime() != null ? task.getDueTime() : LocalTime.of(23, 59);
            return dueTime.isBefore(reference.toLocalTime());
        }
        return false;
    }

    private Long readTaskId(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isIntegralNumber()) {
            return node.asLong();
        }
        if (node.isTextual()) {
            try {
                return Long.parseLong(node.asText().trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private String cleanReason(JsonNode node) {
        if (node == null || node.isNull() || !node.isTextual()) {
            return "Prioritized based on your upcoming schedule.";
        }
        String collapsed = node.asText().replaceAll("\\s+", " ").trim();
        if (collapsed.isEmpty() || "null".equalsIgnoreCase(collapsed)) {
            return "Prioritized based on your upcoming schedule.";
        }
        if (collapsed.length() <= MAX_REASON_LENGTH) {
            return collapsed;
        }
        int lastSpace = collapsed.lastIndexOf(' ', MAX_REASON_LENGTH);
        String cut = lastSpace > MAX_REASON_LENGTH / 2
            ? collapsed.substring(0, lastSpace)
            : collapsed.substring(0, MAX_REASON_LENGTH);
        return cut.trim();
    }
}
