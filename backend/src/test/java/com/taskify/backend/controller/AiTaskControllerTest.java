package com.taskify.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.exception.AiServiceException;
import com.taskify.backend.service.ai.TaskParserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AiTaskController.class)
class AiTaskControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private TaskParserService taskParserService;

    @Test
    void returnsParsedTaskOnValidRequest() throws Exception {
        ParseTaskRequest request = new ParseTaskRequest(
            "submit report Friday 5pm, important, work",
            "2026-12-24T10:00:00",
            "Asia/Kolkata",
            List.of("Work", "Personal")
        );

        when(taskParserService.parseTask(any(ParseTaskRequest.class)))
            .thenReturn(new ParsedTaskResponse(
                "Submit report",
                null,
                "Work",
                true,
                "2026-12-25",
                "17:00"
            ));

        mockMvc.perform(post("/api/ai/parse-task")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Submit report"))
            .andExpect(jsonPath("$.category").value("Work"))
            .andExpect(jsonPath("$.important").value(true))
            .andExpect(jsonPath("$.dueDate").value("2026-12-25"))
            .andExpect(jsonPath("$.dueTime").value("17:00"));
    }

    @Test
    void rejectsBlankText() throws Exception {
        ParseTaskRequest request = new ParseTaskRequest("   ", null, null, null);

        mockMvc.perform(post("/api/ai/parse-task")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.details.text").exists());

        verifyNoInteractions(taskParserService);
    }

    @Test
    void rejectsTextLongerThan300Characters() throws Exception {
        String tooLong = "x".repeat(301);
        ParseTaskRequest request = new ParseTaskRequest(tooLong, null, null, null);

        mockMvc.perform(post("/api/ai/parse-task")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.details.text").exists());

        verifyNoInteractions(taskParserService);
    }

    @Test
    void acceptsTextOfExactly300Characters() throws Exception {
        String exact = "a".repeat(300);
        ParseTaskRequest request = new ParseTaskRequest(exact, null, null, null);

        when(taskParserService.parseTask(any(ParseTaskRequest.class)))
            .thenReturn(new ParsedTaskResponse("Long task", null, null, false, null, null));

        mockMvc.perform(post("/api/ai/parse-task")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Long task"));
    }

    @Test
    void returns503WhenOllamaUnavailable() throws Exception {
        ParseTaskRequest request = new ParseTaskRequest("buy milk", null, null, null);

        when(taskParserService.parseTask(any(ParseTaskRequest.class)))
            .thenThrow(new AiServiceException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Could not reach Ollama at http://localhost:11434. Make sure Ollama is running and try again."
            ));

        mockMvc.perform(post("/api/ai/parse-task")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isServiceUnavailable())
            .andExpect(jsonPath("$.status").value(503))
            .andExpect(jsonPath("$.message").value(
                "Could not reach Ollama at http://localhost:11434. Make sure Ollama is running and try again."
            ));
    }

    @Test
    void returns504WhenOllamaTimesOut() throws Exception {
        ParseTaskRequest request = new ParseTaskRequest("buy milk", null, null, null);

        when(taskParserService.parseTask(any(ParseTaskRequest.class)))
            .thenThrow(new AiServiceException(
                HttpStatus.GATEWAY_TIMEOUT,
                "Ollama timed out after 60 seconds."
            ));

        mockMvc.perform(post("/api/ai/parse-task")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isGatewayTimeout())
            .andExpect(jsonPath("$.status").value(504));
    }
}
