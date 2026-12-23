package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.PlanDayRequest;
import com.taskify.backend.dto.PlanDayResponse;
import com.taskify.backend.model.Task;
import com.taskify.backend.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class OllamaDayPlannerServiceTest {

    private TaskRepository taskRepository;
    private OllamaChatClient chatClient;
    private OllamaDayPlannerService service;

    @BeforeEach
    void setUp() {
        taskRepository = mock(TaskRepository.class);
        chatClient = mock(OllamaChatClient.class);
        service = new OllamaDayPlannerService(
            taskRepository,
            chatClient,
            new DayPlanValidator(new ObjectMapper())
        );
    }

    @Test
    void returnsEmptyMessageWithoutCallingOllamaWhenNoTasksInWindow() {
        Task farFuture = makeTask(10L, "Future task", LocalDate.of(2027, 1, 10));
        Task noDate = makeTask(11L, "Undated task", null);

        when(taskRepository.searchTasks("Inprogress", null, null, null))
            .thenReturn(List.of(farFuture, noDate));

        PlanDayResponse response = service.planDay(
            new PlanDayRequest("2026-12-24T10:00:00", "Asia/Kolkata")
        );

        assertTrue(response.getItems().isEmpty());
        assertEquals(
            "No overdue or upcoming incomplete tasks due in the next 3 days.",
            response.getMessage()
        );
        verifyNoInteractions(chatClient);
    }

    @Test
    @SuppressWarnings("unchecked")
    void sendsOnlyOverdueTodayAndNext3DaysTasksToOllama() {
        Task overdue = makeTask(1L, "Overdue task", LocalDate.of(2026, 12, 22));
        Task today = makeTask(2L, "Today task", LocalDate.of(2026, 12, 24));
        Task day3 = makeTask(3L, "Day three task", LocalDate.of(2026, 12, 27));
        Task day4 = makeTask(4L, "Day four task", LocalDate.of(2026, 12, 28));
        Task noDate = makeTask(5L, "No date task", null);

        when(taskRepository.searchTasks("Inprogress", null, null, null))
            .thenReturn(List.of(overdue, today, day3, day4, noDate));

        when(chatClient.chat(anyString(), anyString(), any()))
            .thenReturn("""
                {
                  "items": [
                    { "taskId": 1, "reason": "Overdue." },
                    { "taskId": 2, "reason": "Due today." },
                    { "taskId": 3, "reason": "Due in 3 days." },
                    { "taskId": 4, "reason": "Should be dropped because out of window." }
                  ]
                }
                """);

        PlanDayResponse response = service.planDay(
            new PlanDayRequest("2026-12-24T10:00:00", "Asia/Kolkata")
        );

        ArgumentCaptor<String> userPromptCaptor = ArgumentCaptor.forClass(String.class);
        verify(chatClient).chat(anyString(), userPromptCaptor.capture(), any());
        String sentPrompt = userPromptCaptor.getValue();

        assertTrue(sentPrompt.contains("ID 1"));
        assertTrue(sentPrompt.contains("ID 2"));
        assertTrue(sentPrompt.contains("ID 3"));
        assertFalse(sentPrompt.contains("ID 4"));
        assertFalse(sentPrompt.contains("ID 5"));

        assertEquals(3, response.getItems().size());
        assertEquals(List.of(1L, 2L, 3L),
            response.getItems().stream().map(i -> i.getTaskId()).toList());
    }

    private Task makeTask(Long id, String title, LocalDate dueDate) {
        Task task = new Task();
        task.setId(id);
        task.setTitle(title);
        task.setStatus("Inprogress");
        task.setImportant(false);
        task.setDueDate(dueDate);
        return task;
    }
}
