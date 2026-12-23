package com.taskify.backend.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.dto.PlanDayItemResponse;
import com.taskify.backend.dto.PlanDayRequest;
import com.taskify.backend.dto.PlanDayResponse;
import com.taskify.backend.exception.AiServiceException;
import com.taskify.backend.exception.ResourceNotFoundException;
import com.taskify.backend.model.Task;
import com.taskify.backend.service.TaskService;
import com.taskify.backend.service.ai.DayPlannerService;
import com.taskify.backend.service.ai.TaskBreakdownService;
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

    @MockitoBean
    private TaskBreakdownService taskBreakdownService;

    @MockitoBean
    private DayPlannerService dayPlannerService;

    @MockitoBean
    private TaskService taskService;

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
                "Submit the work report on Friday evening.",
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
            .thenReturn(new ParsedTaskResponse("Long task", "Short summary.", null, false, null, null));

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

    @Test
    void returnsBreakdownSuggestionsWithoutSaving() throws Exception {
        Task task = new Task();
        task.setId(42L);
        task.setTitle("Prepare demo");

        when(taskService.getTaskById(42L)).thenReturn(task);
        when(taskBreakdownService.breakDownTask(task))
            .thenReturn(List.of("Draft outline", "Build slides", "Practice walkthrough", "Share deck"));

        mockMvc.perform(post("/api/ai/tasks/42/breakdown"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.subtasks.length()").value(4))
            .andExpect(jsonPath("$.subtasks[0]").value("Draft outline"));
    }

    @Test
    void returns404WhenBreakingDownMissingTask() throws Exception {
        when(taskService.getTaskById(999L))
            .thenThrow(new ResourceNotFoundException("Task not found with id: 999"));

        mockMvc.perform(post("/api/ai/tasks/999/breakdown"))
            .andExpect(status().isNotFound());

        verifyNoInteractions(taskBreakdownService);
    }

    @Test
    void returns503WhenBreakdownOllamaUnavailable() throws Exception {
        Task task = new Task();
        task.setId(1L);
        task.setTitle("Plan trip");

        when(taskService.getTaskById(1L)).thenReturn(task);
        when(taskBreakdownService.breakDownTask(task))
            .thenThrow(new AiServiceException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Could not reach Ollama at http://localhost:11434."
            ));

        mockMvc.perform(post("/api/ai/tasks/1/breakdown"))
            .andExpect(status().isServiceUnavailable())
            .andExpect(jsonPath("$.status").value(503));
    }

    @Test
    void returnsDayPlanFromOllama() throws Exception {
        PlanDayRequest request = new PlanDayRequest("2026-12-24T10:00:00", "Asia/Kolkata");
        PlanDayResponse plan = new PlanDayResponse(
            List.of(
                new PlanDayItemResponse(1L, "Overdue bill", "Finance", true, "2026-12-23", "18:00", true, "Overdue and important."),
                new PlanDayItemResponse(2L, "Demo prep", "Work", false, "2026-12-24", "15:00", false, "Due later today.")
            ),
            null
        );

        when(dayPlannerService.planDay(any(PlanDayRequest.class))).thenReturn(plan);

        mockMvc.perform(post("/api/ai/plan-day")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items.length()").value(2))
            .andExpect(jsonPath("$.items[0].taskId").value(1))
            .andExpect(jsonPath("$.items[0].overdue").value(true))
            .andExpect(jsonPath("$.items[0].reason").value("Overdue and important."));
    }

    @Test
    void returnsEmptyDayPlanGracefully() throws Exception {
        when(dayPlannerService.planDay(any(PlanDayRequest.class)))
            .thenReturn(new PlanDayResponse(
                List.of(),
                "No overdue or upcoming incomplete tasks due in the next 3 days."
            ));

        mockMvc.perform(post("/api/ai/plan-day")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentDateTime\":\"2026-12-24T10:00:00\",\"timeZone\":\"Asia/Kolkata\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items.length()").value(0))
            .andExpect(jsonPath("$.message").value("No overdue or upcoming incomplete tasks due in the next 3 days."));
    }

    @Test
    void returns503WhenPlanDayOllamaUnavailable() throws Exception {
        when(dayPlannerService.planDay(any(PlanDayRequest.class)))
            .thenThrow(new AiServiceException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Could not reach Ollama at http://localhost:11434."
            ));

        mockMvc.perform(post("/api/ai/plan-day")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isServiceUnavailable())
            .andExpect(jsonPath("$.status").value(503));
    }

    @Test
    void returns504WhenPlanDayOllamaTimesOut() throws Exception {
        when(dayPlannerService.planDay(any(PlanDayRequest.class)))
            .thenThrow(new AiServiceException(
                HttpStatus.GATEWAY_TIMEOUT,
                "Ollama timed out after 60 seconds."
            ));

        mockMvc.perform(post("/api/ai/plan-day")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isGatewayTimeout())
            .andExpect(jsonPath("$.status").value(504));
    }
}
