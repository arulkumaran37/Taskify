package com.taskify.backend.controller;

import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.service.ai.TaskParserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
public class AiTaskController {

    private final TaskParserService taskParserService;

    public AiTaskController(TaskParserService taskParserService) {
        this.taskParserService = taskParserService;
    }

    @PostMapping("/parse-task")
    public ParsedTaskResponse parseTask(@Valid @RequestBody ParseTaskRequest request) {
        return taskParserService.parseTask(request);
    }
}
