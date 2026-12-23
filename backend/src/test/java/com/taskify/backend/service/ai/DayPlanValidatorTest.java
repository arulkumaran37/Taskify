package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.PlanDayItemResponse;
import com.taskify.backend.exception.AiServiceException;
import com.taskify.backend.model.Task;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DayPlanValidatorTest {

    private DayPlanValidator validator;
    private ZonedDateTime reference;
    private List<Task> candidates;

    @BeforeEach
    void setUp() {
        validator = new DayPlanValidator(new ObjectMapper());
        reference = ZonedDateTime.of(2026, 12, 24, 10, 0, 0, 0, ZoneId.of("Asia/Kolkata"));

        candidates = List.of(
            makeTask(1L, "Overdue bill", "Finance", true, LocalDate.of(2026, 12, 23), LocalTime.of(18, 0)),
            makeTask(2L, "Demo prep", "Work", true, LocalDate.of(2026, 12, 24), LocalTime.of(15, 0)),
            makeTask(3L, "Buy groceries", "Errands", false, LocalDate.of(2026, 12, 26), null)
        );
    }

    @Test
    void validatesOrderEnrichesFieldsAndDropsUnknownAndDuplicateIds() {
        String json = """
            {
              "items": [
                { "taskId": 999, "reason": "Hallucinated ID" },
                { "taskId": 1, "reason": "Already overdue and marked important." },
                { "taskId": 2, "reason": "Due today afternoon." },
                { "taskId": 1, "reason": "Duplicate of task 1" },
                { "taskId": 3, "reason": "Upcoming errand in two days." }
              ]
            }
            """;

        List<PlanDayItemResponse> result = validator.validateAndEnrich(json, candidates, reference);

        assertEquals(3, result.size());
        assertEquals(1L, result.get(0).getTaskId());
        assertEquals("Overdue bill", result.get(0).getTitle());
        assertTrue(result.get(0).isOverdue());
        assertTrue(result.get(0).isImportant());
        assertEquals("Finance", result.get(0).getCategory());

        assertEquals(2L, result.get(1).getTaskId());
        assertFalse(result.get(1).isOverdue());
        assertEquals("15:00", result.get(1).getDueTime());

        assertEquals(3L, result.get(2).getTaskId());
        assertFalse(result.get(2).isOverdue());
    }

    @Test
    void collapsesWhitespaceAndCapsReasonAt140Characters() {
        String longReason = "Finish this task right away because it is overdue, marked as important, blocks other work, and has been sitting at the top of your list for days already.";
        String json = """
            {
              "items": [
                { "taskId": 1, "reason": "%s" }
              ]
            }
            """.formatted(longReason);

        List<PlanDayItemResponse> result = validator.validateAndEnrich(json, candidates, reference);

        assertEquals(1, result.size());
        assertTrue(result.get(0).getReason().length() <= 140);
        assertFalse(result.get(0).getReason().endsWith(" "));
    }

    @Test
    void throwsBadGatewayWhenOnlyUnknownIdsReturned() {
        String json = """
            {
              "items": [
                { "taskId": 555, "reason": "Not in candidate list" }
              ]
            }
            """;

        AiServiceException ex = assertThrows(
            AiServiceException.class,
            () -> validator.validateAndEnrich(json, candidates, reference)
        );
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }

    @Test
    void throwsBadGatewayOnMalformedJson() {
        AiServiceException ex = assertThrows(
            AiServiceException.class,
            () -> validator.validateAndEnrich("{not json", candidates, reference)
        );
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }

    private Task makeTask(
        Long id,
        String title,
        String category,
        boolean important,
        LocalDate dueDate,
        LocalTime dueTime
    ) {
        Task task = new Task();
        task.setId(id);
        task.setTitle(title);
        task.setCategory(category);
        task.setStatus("Inprogress");
        task.setImportant(important);
        task.setDueDate(dueDate);
        task.setDueTime(dueTime);
        return task;
    }
}
