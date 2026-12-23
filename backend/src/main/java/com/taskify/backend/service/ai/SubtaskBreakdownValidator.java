package com.taskify.backend.service.ai;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.exception.AiServiceException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Component
public class SubtaskBreakdownValidator {

    public static final int MAX_SUBTASKS = 6;
    public static final int MAX_SUBTASK_LENGTH = 120;

    private final ObjectMapper objectMapper;

    public SubtaskBreakdownValidator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public List<String> validateAndNormalize(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned an empty breakdown response."
            );
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawJson);
        } catch (JsonProcessingException ex) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI returned invalid JSON for task breakdown.",
                ex
            );
        }

        JsonNode listNode = root != null && root.isObject() ? root.get("subtasks") : null;
        if (listNode == null || !listNode.isArray()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI response did not contain a subtasks list."
            );
        }

        Set<String> seen = new LinkedHashSet<>();
        List<String> result = new ArrayList<>();

        for (JsonNode item : listNode) {
            if (result.size() >= MAX_SUBTASKS) {
                break;
            }
            if (item == null || !item.isTextual()) {
                continue;
            }
            String cleaned = cleanTitle(item.asText());
            if (cleaned == null) {
                continue;
            }
            String key = cleaned.toLowerCase(Locale.ENGLISH);
            if (seen.add(key)) {
                result.add(cleaned);
            }
        }

        if (result.isEmpty()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "AI did not return any usable subtasks."
            );
        }

        return result;
    }

    private String cleanTitle(String raw) {
        String collapsed = raw.replaceAll("\\s+", " ").trim();
        if (collapsed.isEmpty() || "null".equalsIgnoreCase(collapsed)) {
            return null;
        }
        if (collapsed.length() <= MAX_SUBTASK_LENGTH) {
            return collapsed;
        }
        int lastSpace = collapsed.lastIndexOf(' ', MAX_SUBTASK_LENGTH);
        String cut = lastSpace > MAX_SUBTASK_LENGTH / 2
            ? collapsed.substring(0, lastSpace)
            : collapsed.substring(0, MAX_SUBTASK_LENGTH);
        return cut.trim();
    }
}
