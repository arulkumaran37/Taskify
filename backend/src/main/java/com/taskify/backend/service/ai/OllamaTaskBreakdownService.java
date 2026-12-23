package com.taskify.backend.service.ai;

import com.taskify.backend.model.Task;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class OllamaTaskBreakdownService implements TaskBreakdownService {

    private final OllamaChatClient chatClient;
    private final SubtaskBreakdownValidator validator;

    public OllamaTaskBreakdownService(
        OllamaChatClient chatClient,
        SubtaskBreakdownValidator validator
    ) {
        this.chatClient = chatClient;
        this.validator = validator;
    }

    @Override
    public List<String> breakDownTask(Task task) {
        String systemPrompt = buildSystemPrompt();
        String userContent = buildUserContent(task);
        String content = chatClient.chat(systemPrompt, userContent, buildJsonSchema());
        return validator.validateAndNormalize(content);
    }

    String buildSystemPrompt() {
        return """
            Break the given task into 4 to 6 short, practical, ordered subtasks.
            Rules:
            - Return ONLY valid JSON matching the schema.
            - Each subtask must be a clear, actionable step under 120 characters.
            - Do not include numbering, bullet characters, or duplicates.
            - Stay grounded in the task title and description; do not invent unrelated facts or deadlines.
            """;
    }

    Map<String, Object> buildJsonSchema() {
        Map<String, Object> itemsSchema = new LinkedHashMap<>();
        itemsSchema.put("type", "string");
        itemsSchema.put("maxLength", SubtaskBreakdownValidator.MAX_SUBTASK_LENGTH);

        Map<String, Object> subtasksProp = new LinkedHashMap<>();
        subtasksProp.put("type", "array");
        subtasksProp.put("items", itemsSchema);
        subtasksProp.put("minItems", 1);
        subtasksProp.put("maxItems", SubtaskBreakdownValidator.MAX_SUBTASKS);

        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", Map.of("subtasks", subtasksProp));
        schema.put("required", List.of("subtasks"));
        schema.put("additionalProperties", false);
        return schema;
    }

    private String buildUserContent(Task task) {
        StringBuilder sb = new StringBuilder();
        sb.append("Task title: ").append(task.getTitle());
        if (task.getDescription() != null && !task.getDescription().isBlank()) {
            sb.append("\nDescription: ").append(task.getDescription());
        }
        if (task.getCategory() != null && !task.getCategory().isBlank()) {
            sb.append("\nCategory: ").append(task.getCategory());
        }
        return sb.toString();
    }
}
