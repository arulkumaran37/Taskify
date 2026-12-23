package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.exception.AiServiceException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ParsedTaskValidatorTest {

    private static final List<String> CATEGORIES = List.of(
        "Work", "Personal", "Study", "Health", "Finance", "Errands"
    );

    private ParsedTaskValidator validator;
    private ZonedDateTime morningNow;

    @BeforeEach
    void setUp() {
        validator = new ParsedTaskValidator(new ObjectMapper());
        morningNow = ZonedDateTime.of(2026, 12, 24, 10, 0, 0, 0, ZoneId.of("Asia/Kolkata"));
    }

    @Test
    void parsesValidFullResponse() {
        String json = """
            {
              "title": "Submit report",
              "description": "Send Q4 summary to manager",
              "category": "work",
              "important": true,
              "dueDate": "2026-12-25",
              "dueTime": "17:00"
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals("Submit report", result.getTitle());
        assertEquals("Send Q4 summary to manager", result.getDescription());
        assertEquals("Work", result.getCategory());
        assertTrue(result.isImportant());
        assertEquals("2026-12-25", result.getDueDate());
        assertEquals("17:00", result.getDueTime());
    }

    @Test
    void keepsDateAndTimeNullWhenNotMentioned() {
        String json = """
            {
              "title": "Organize desk",
              "description": null,
              "category": "Personal",
              "important": false,
              "dueDate": null,
              "dueTime": null
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals("Organize desk", result.getTitle());
        assertNull(result.getDescription());
        assertEquals("Personal", result.getCategory());
        assertFalse(result.isImportant());
        assertNull(result.getDueDate());
        assertNull(result.getDueTime());
    }

    @Test
    void usesTodayWhenTimeWithoutDateIsUpcoming() {
        String json = """
            {
              "title": "Call Alex",
              "description": null,
              "category": null,
              "important": false,
              "dueDate": null,
              "dueTime": "17:00"
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals("2026-12-24", result.getDueDate());
        assertEquals("17:00", result.getDueTime());
    }

    @Test
    void usesTomorrowWhenTimeWithoutDateHasPassed() {
        ZonedDateTime eveningNow = ZonedDateTime.of(2026, 12, 24, 18, 30, 0, 0, ZoneId.of("Asia/Kolkata"));
        String json = """
            {
              "title": "Call Alex",
              "description": null,
              "category": null,
              "important": false,
              "dueDate": null,
              "dueTime": "17:00"
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, eveningNow, CATEGORIES);

        assertEquals("2026-12-25", result.getDueDate());
        assertEquals("17:00", result.getDueTime());
    }

    @Test
    void usesTomorrowWhenTimeWithoutDateEqualsCurrentMinute() {
        ZonedDateTime exactNow = ZonedDateTime.of(2026, 12, 24, 17, 0, 15, 0, ZoneId.of("Asia/Kolkata"));
        String json = """
            {
              "title": "Standup reminder",
              "description": null,
              "category": null,
              "important": false,
              "dueDate": null,
              "dueTime": "17:00"
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, exactNow, CATEGORIES);

        assertEquals("2026-12-25", result.getDueDate());
        assertEquals("17:00", result.getDueTime());
    }

    @Test
    void keepsDateAndNullTimeWhenOnlyDateGiven() {
        String json = """
            {
              "title": "Renew passport",
              "description": null,
              "category": "Personal",
              "important": false,
              "dueDate": "2026-12-28",
              "dueTime": null
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals("2026-12-28", result.getDueDate());
        assertNull(result.getDueTime());
    }

    @Test
    void nullsInvalidDateAndTimeFormats() {
        String json = """
            {
              "title": "Check flights",
              "description": null,
              "category": null,
              "important": false,
              "dueDate": "2026-02-30",
              "dueTime": "25:99"
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertNull(result.getDueDate());
        assertNull(result.getDueTime());
    }

    @Test
    void throwsWhenTitleMissingOrBlank() {
        String json = """
            {
              "title": "   ",
              "description": null,
              "category": null,
              "important": false,
              "dueDate": null,
              "dueTime": null
            }
            """;

        AiServiceException ex = assertThrows(
            AiServiceException.class,
            () -> validator.validateAndNormalize(json, morningNow, CATEGORIES)
        );
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }

    @Test
    void throwsWhenJsonIsMalformed() {
        AiServiceException ex = assertThrows(
            AiServiceException.class,
            () -> validator.validateAndNormalize("{not valid json", morningNow, CATEGORIES)
        );
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }

    @Test
    void truncatesOversizedTitleAndCategory() {
        String longTitle = "A".repeat(250);
        String longCategory = "C".repeat(80);
        String json = """
            {
              "title": "%s",
              "description": null,
              "category": "%s",
              "important": false,
              "dueDate": null,
              "dueTime": null
            }
            """.formatted(longTitle, longCategory);

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals(200, result.getTitle().length());
        assertEquals(50, result.getCategory().length());
    }

    @Test
    void collapsesWhitespaceInDescription() {
        String json = """
            {
              "title": "Submit report",
              "description": "Submit the report\\n  before the deadline.",
              "category": "Work",
              "important": true,
              "dueDate": "2026-12-25",
              "dueTime": "17:00"
            }
            """;

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals("Submit the report before the deadline.", result.getDescription());
    }

    @Test
    void truncatesDescriptionOver150CharactersAtWordBoundary() {
        String longDescription = "Prepare and review the quarterly project summary document carefully, organize the key points, verify the formatting, and submit the final report on time without missing any details.";
        String json = """
            {
              "title": "Submit report",
              "description": "%s",
              "category": "Work",
              "important": false,
              "dueDate": null,
              "dueTime": null
            }
            """.formatted(longDescription);

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertTrue(result.getDescription().length() <= 150);
        assertFalse(result.getDescription().endsWith(" "));
        assertTrue(longDescription.startsWith(result.getDescription()));
    }

    @Test
    void hardCapsUnbrokenDescriptionAt150Characters() {
        String unbroken = "D".repeat(200);
        String json = """
            {
              "title": "Task",
              "description": "%s",
              "category": null,
              "important": false,
              "dueDate": null,
              "dueTime": null
            }
            """.formatted(unbroken);

        ParsedTaskResponse result = validator.validateAndNormalize(json, morningNow, CATEGORIES);

        assertEquals(150, result.getDescription().length());
    }

    @Test
    void calendarLookupContainsFourteenDaysWithWeekdays() {
        String lookup = PromptDateHelper.buildCalendarLookup(morningNow);
        String[] lines = lookup.split("\n");

        assertEquals(14, lines.length);
        assertTrue(lines[0].contains("2026-12-24 (Thursday) [Today]"));
        assertTrue(lines[1].contains("2026-12-25 (Friday) [Tomorrow]"));
        assertTrue(lines[13].contains("2027-01-06 (Wednesday)"));
    }
}
