package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.config.AiProperties;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OllamaTaskParserServiceTest {

    private OllamaTaskParserService createService() {
        ObjectMapper mapper = new ObjectMapper();
        OllamaChatClient client = new OllamaChatClient(RestClient.create(), new AiProperties(), mapper);
        return new OllamaTaskParserService(client, new ParsedTaskValidator(mapper));
    }

    @Test
    void systemPromptInstructsShortFactGroundedDescription() {
        OllamaTaskParserService service = createService();
        ZonedDateTime reference = ZonedDateTime.of(2026, 12, 24, 10, 0, 0, 0, ZoneId.of("Asia/Kolkata"));
        String prompt = service.buildSystemPrompt(reference, List.of("Work", "Personal"));

        assertTrue(prompt.contains("max 150 characters"));
        assertTrue(prompt.contains("based only on the typed text"));
        assertTrue(prompt.contains("Do not invent names, places, numbers, deadlines, or other facts."));
    }

    @Test
    @SuppressWarnings("unchecked")
    void jsonSchemaRequiresDescriptionStringWithMaxLength150() {
        OllamaTaskParserService service = createService();
        Map<String, Object> schema = service.buildJsonSchema();
        Map<String, Object> properties = (Map<String, Object>) schema.get("properties");
        Map<String, Object> description = (Map<String, Object>) properties.get("description");

        assertEquals("string", description.get("type"));
        assertEquals(150, description.get("maxLength"));
    }
}
