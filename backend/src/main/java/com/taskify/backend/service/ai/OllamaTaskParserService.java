package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.config.AiProperties;
import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.exception.AiServiceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;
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

    private final RestClient ollamaRestClient;
    private final AiProperties aiProperties;
    private final ParsedTaskValidator validator;
    private final ObjectMapper objectMapper;

    public OllamaTaskParserService(
        RestClient ollamaRestClient,
        AiProperties aiProperties,
        ParsedTaskValidator validator,
        ObjectMapper objectMapper
    ) {
        this.ollamaRestClient = ollamaRestClient;
        this.aiProperties = aiProperties;
        this.validator = validator;
        this.objectMapper = objectMapper;
    }

    @Override
    public ParsedTaskResponse parseTask(ParseTaskRequest request) {
        ZonedDateTime reference = PromptDateHelper.resolveReferenceDateTime(
            request.getCurrentDateTime(),
            request.getTimeZone()
        );
        String systemPrompt = buildSystemPrompt(reference, request.getCategories());

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", aiProperties.getModel());
        payload.put("messages", List.of(
            Map.of("role", "system", "content", systemPrompt),
            Map.of("role", "user", "content", request.getText().trim())
        ));
        payload.put("stream", false);
        payload.put("think", false);
        payload.put("format", buildJsonSchema());
        payload.put("options", Map.of("temperature", 0));

        String responseBody;
        try {
            responseBody = ollamaRestClient.post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(String.class);
        } catch (ResourceAccessException ex) {
            if (isTimeout(ex)) {
                throw new AiServiceException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Ollama timed out after " + aiProperties.getTimeoutSeconds()
                        + " seconds. Please try again or try a shorter task.",
                    ex
                );
            }
            throw new AiServiceException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Could not reach Ollama at " + aiProperties.getBaseUrl()
                    + ". Make sure Ollama is running and try again.",
                ex
            );
        } catch (RestClientResponseException ex) {
            handleHttpError(ex);
            return null;
        }

        String content = extractMessageContent(responseBody);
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
            - "description": extra details if mentioned, otherwise null.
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

    private Map<String, Object> buildJsonSchema() {
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("title", Map.of("type", "string"));
        properties.put("description", Map.of("type", List.of("string", "null")));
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

    private String extractMessageContent(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "Ollama returned an empty response."
            );
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode errorNode = root.get("error");
            if (errorNode != null && errorNode.isTextual() && !errorNode.asText().isBlank()) {
                String msg = errorNode.asText();
                if (msg.toLowerCase(Locale.ENGLISH).contains("not found")) {
                    throw missingModelException(null);
                }
                throw new AiServiceException(HttpStatus.BAD_GATEWAY, "Ollama error: " + msg);
            }
            JsonNode contentNode = root.path("message").get("content");
            if (contentNode == null || !contentNode.isTextual() || contentNode.asText().isBlank()) {
                throw new AiServiceException(
                    HttpStatus.BAD_GATEWAY,
                    "Ollama response did not contain message content."
                );
            }
            return contentNode.asText();
        } catch (AiServiceException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new AiServiceException(
                HttpStatus.BAD_GATEWAY,
                "Could not read response from Ollama.",
                ex
            );
        }
    }

    private void handleHttpError(RestClientResponseException ex) {
        String body = ex.getResponseBodyAsString();
        String lower = body != null ? body.toLowerCase(Locale.ENGLISH) : "";
        if (ex.getStatusCode().value() == 404 || lower.contains("not found")) {
            throw missingModelException(ex);
        }
        throw new AiServiceException(
            HttpStatus.BAD_GATEWAY,
            "Ollama returned HTTP " + ex.getStatusCode().value() + ".",
            ex
        );
    }

    private AiServiceException missingModelException(Throwable cause) {
        String model = aiProperties.getModel();
        return new AiServiceException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "Ollama model '" + model + "' was not found. Pull it with: ollama pull " + model,
            cause
        );
    }

    private boolean isTimeout(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof HttpTimeoutException || current instanceof SocketTimeoutException) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }
}
