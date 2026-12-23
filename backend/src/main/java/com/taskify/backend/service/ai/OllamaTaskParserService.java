package com.taskify.backend.service.ai;

import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;
import org.springframework.stereotype.Service;

import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class OllamaTaskParserService implements TaskParserService {

    private static final DateTimeFormatter PROMPT_DATE = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final DateTimeFormatter PROMPT_TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final OllamaChatClient chatClient;
    private final ParsedTaskValidator validator;

    public OllamaTaskParserService(
        OllamaChatClient chatClient,
        ParsedTaskValidator validator
    ) {
        this.chatClient = chatClient;
        this.validator = validator;
    }

    @Override
    public ParsedTaskResponse parseTask(ParseTaskRequest request) {
        ZonedDateTime reference = PromptDateHelper.resolveReferenceDateTime(
            request.getCurrentDateTime(),
            request.getTimeZone()
        );
        String systemPrompt = buildSystemPrompt(reference, request.getCategories());
        String content = chatClient.chat(systemPrompt, request.getText().trim(), buildJsonSchema());
        return validator.validateAndNormalize(content, reference, request.getCategories());
    }

    String buildSystemPrompt(ZonedDateTime reference, List<String> categories) {
        String weekday = reference.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);
        String calendarLookup = PromptDateHelper.buildCalendarLookup(reference);
        String categoriesText = (categories == null || categories.isEmpty())
            ? "Work, Personal, Study, Health, Finance, Errands"
            : categories.stream()
                .filter(c -> c != null && !c.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(", "));

        return """
            You extract structured task fields from a short natural language sentence.
            Current local date: %s (%s)
            Current local time: %s
            Time zone: %s

            Upcoming 14-day calendar (look up weekday names here instead of calculating):
            %s

            Available categories: %s

            Rules:
            - Return ONLY valid JSON matching the schema.
            - "title": short, clean task title without scheduling/priority words.
            - "description": always write one short sentence (max 150 characters) describing what the task involves, based only on the typed text. Do not invent names, places, numbers, deadlines, or other facts.
            - "category": match one of the available categories when implied or named, otherwise null.
            - "important": true only if words like important, urgent, high priority, asap, or critical appear; otherwise false.
            - "dueDate": yyyy-MM-dd looked up from the 14-day calendar above, or null if no date or weekday was mentioned.
            - "dueTime": 24-hour HH:mm if a time was mentioned, or null if no time was mentioned.
            - Never invent a date or time that was not mentioned in the input.
            """.formatted(
            reference.toLocalDate().format(PROMPT_DATE),
            weekday,
            reference.toLocalTime().format(PROMPT_TIME),
            reference.getZone().getId(),
            calendarLookup,
            categoriesText
        );
    }

    Map<String, Object> buildJsonSchema() {
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("title", Map.of("type", "string"));
        properties.put("description", Map.of("type", "string", "maxLength", 150));
        properties.put("category", Map.of("type", List.of("string", "null")));
        properties.put("important", Map.of("type", "boolean"));
        properties.put("dueDate", Map.of("type", List.of("string", "null")));
        properties.put("dueTime", Map.of("type", List.of("string", "null")));

        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", properties);
        schema.put("required", List.of("title", "description", "category", "important", "dueDate", "dueTime"));
        schema.put("additionalProperties", false);
        return schema;
    }
}
