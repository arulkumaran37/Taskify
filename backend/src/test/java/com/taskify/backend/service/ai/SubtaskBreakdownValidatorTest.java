package com.taskify.backend.service.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.exception.AiServiceException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SubtaskBreakdownValidatorTest {

    private SubtaskBreakdownValidator validator;

    @BeforeEach
    void setUp() {
        validator = new SubtaskBreakdownValidator(new ObjectMapper());
    }

    @Test
    void returnsCleanOrderedSubtasks() {
        String json = """
            {
              "subtasks": [
                "Outline key sections",
                "Draft main content",
                "Add supporting charts",
                "Proofread and send"
              ]
            }
            """;

        List<String> result = validator.validateAndNormalize(json);

        assertEquals(List.of(
            "Outline key sections",
            "Draft main content",
            "Add supporting charts",
            "Proofread and send"
        ), result);
    }

    @Test
    void removesBlanksDuplicatesAndCapsAtSixItems() {
        String json = """
            {
              "subtasks": [
                "   ",
                "Draft  outline",
                "draft outline",
                "Gather data",
                "Build slides",
                "Review notes",
                "Rehearse talk",
                "Send deck",
                "Extra seventh step"
              ]
            }
            """;

        List<String> result = validator.validateAndNormalize(json);

        assertEquals(6, result.size());
        assertEquals(List.of(
            "Draft outline",
            "Gather data",
            "Build slides",
            "Review notes",
            "Rehearse talk",
            "Send deck"
        ), result);
    }

    @Test
    void truncatesOverlongSubtaskTitleTo120Characters() {
        String longStep = "Prepare the complete project documentation including setup steps, API endpoint details, testing instructions, and final review notes for the whole team.";
        String json = """
            {
              "subtasks": ["%s"]
            }
            """.formatted(longStep);

        List<String> result = validator.validateAndNormalize(json);

        assertEquals(1, result.size());
        assertTrue(result.get(0).length() <= 120);
        assertFalse(result.get(0).endsWith(" "));
    }

    @Test
    void rejectsEmptyOrAllBlankSubtasks() {
        String json = """
            {
              "subtasks": ["   ", "", null]
            }
            """;

        AiServiceException ex = assertThrows(
            AiServiceException.class,
            () -> validator.validateAndNormalize(json)
        );
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }

    @Test
    void rejectsMalformedJson() {
        AiServiceException ex = assertThrows(
            AiServiceException.class,
            () -> validator.validateAndNormalize("{bad json")
        );
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }
}
