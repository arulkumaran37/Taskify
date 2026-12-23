package com.taskify.backend.service.ai;

import com.taskify.backend.dto.PlanDayItemResponse;
import com.taskify.backend.dto.PlanDayRequest;
import com.taskify.backend.dto.PlanDayResponse;
import com.taskify.backend.model.Task;
import com.taskify.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class OllamaDayPlannerService implements DayPlannerService {

    private static final int LOOKAHEAD_DAYS = 3;
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");

    private final TaskRepository taskRepository;
    private final OllamaChatClient chatClient;
    private final DayPlanValidator validator;

    public OllamaDayPlannerService(
        TaskRepository taskRepository,
        OllamaChatClient chatClient,
        DayPlanValidator validator
    ) {
        this.taskRepository = taskRepository;
        this.chatClient = chatClient;
        this.validator = validator;
    }

    @Override
    @Transactional(readOnly = true)
    public PlanDayResponse planDay(PlanDayRequest request) {
        ZonedDateTime reference = PromptDateHelper.resolveReferenceDateTime(
            request != null ? request.getCurrentDateTime() : null,
            request != null ? request.getTimeZone() : null
        );

        LocalDate today = reference.toLocalDate();
        LocalDate maxDate = today.plusDays(LOOKAHEAD_DAYS);

        List<Task> allActiveIncomplete = taskRepository.searchTasks("Inprogress", null, null, null);
        List<Task> candidates = allActiveIncomplete.stream()
            .filter(t -> t.getDueDate() != null && !t.getDueDate().isAfter(maxDate))
            .toList();

        if (candidates.isEmpty()) {
            return new PlanDayResponse(
                List.of(),
                "No overdue or upcoming incomplete tasks due in the next 3 days."
            );
        }

        String systemPrompt = buildSystemPrompt(reference);
        String userContent = buildUserContent(candidates, reference);
        String rawJson = chatClient.chat(systemPrompt, userContent, buildJsonSchema());

        List<PlanDayItemResponse> items = validator.validateAndEnrich(rawJson, candidates, reference);
        return new PlanDayResponse(items, null);
    }

    String buildSystemPrompt(ZonedDateTime reference) {
        String weekday = reference.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
        return """
            You help a user plan their day by ordering their overdue, today's, and next 3 days' tasks.
            Current local date: %s (%s)
            Current local time: %s
            Time zone: %s

            Rules:
            - Return ONLY valid JSON matching the schema.
            - Include only taskId values from the provided list. Never invent or alter IDs.
            - Never repeat a taskId.
            - Give each task one concise reason (one line, max 140 characters) explaining why it sits in that position.
            - Base reasons only on the provided task fields (overdue status, due date/time, priority, category, title).
            """.formatted(
            reference.toLocalDate().format(DATE_FORMAT),
            weekday,
            reference.toLocalTime().format(TIME_FORMAT),
            reference.getZone().getId()
        );
    }

    Map<String, Object> buildJsonSchema() {
        Map<String, Object> itemProperties = new LinkedHashMap<>();
        itemProperties.put("taskId", Map.of("type", "integer"));
        itemProperties.put("reason", Map.of("type", "string", "maxLength", DayPlanValidator.MAX_REASON_LENGTH));

        Map<String, Object> itemSchema = new LinkedHashMap<>();
        itemSchema.put("type", "object");
        itemSchema.put("properties", itemProperties);
        itemSchema.put("required", List.of("taskId", "reason"));
        itemSchema.put("additionalProperties", false);

        Map<String, Object> itemsProp = new LinkedHashMap<>();
        itemsProp.put("type", "array");
        itemsProp.put("items", itemSchema);

        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Map.of("items", itemsProp));
        schema.put("required", List.of("items"));
        schema.put("additionalProperties", false);
        return schema;
    }

    private String buildUserContent(List<Task> candidates, ZonedDateTime reference) {
        LocalDate today = reference.toLocalDate();
        StringBuilder sb = new StringBuilder("Tasks to prioritize:\n");

        for (Task task : candidates) {
            boolean overdue = DayPlanValidator.isTaskOverdue(task, reference);
            String timingTag = overdue
                ? "OVERDUE"
                : task.getDueDate().isEqual(today)
                ? "TODAY"
                : "UPCOMING";

            sb.append("- ID ").append(task.getId())
                .append(" | ").append(timingTag)
                .append(" | Due: ").append(task.getDueDate().format(DATE_FORMAT));
            if (task.getDueTime() != null) {
                sb.append(" ").append(task.getDueTime().format(TIME_FORMAT));
            }
            if (Boolean.TRUE.equals(task.getImportant())) {
                sb.append(" | IMPORTANT");
            }
            if (task.getCategory() != null && !task.getCategory().isBlank()) {
                sb.append(" | Category: ").append(task.getCategory());
            }
            sb.append(" | Title: ").append(task.getTitle()).append('\n');
        }

        return sb.toString().trim();
    }
}
