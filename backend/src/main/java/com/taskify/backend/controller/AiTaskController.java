package com.taskify.backend.controller;

import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;
import com.taskify.backend.dto.PlanDayRequest;
import com.taskify.backend.dto.PlanDayResponse;
import com.taskify.backend.dto.TaskBreakdownResponse;
import com.taskify.backend.model.Task;
import com.taskify.backend.service.TaskService;
import com.taskify.backend.service.ai.DayPlannerService;
import com.taskify.backend.service.ai.TaskBreakdownService;
import com.taskify.backend.service.ai.TaskParserService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiTaskController {

    private final TaskParserService taskParserService;
    private final TaskBreakdownService taskBreakdownService;
    private final DayPlannerService dayPlannerService;
    private final TaskService taskService;

    public AiTaskController(
        TaskParserService taskParserService,
        TaskBreakdownService taskBreakdownService,
        DayPlannerService dayPlannerService,
        TaskService taskService
    ) {
        this.taskParserService = taskParserService;
        this.taskBreakdownService = taskBreakdownService;
        this.dayPlannerService = dayPlannerService;
        this.taskService = taskService;
    }

    @PostMapping("/parse-task")
    public ParsedTaskResponse parseTask(@Valid @RequestBody ParseTaskRequest request) {
        return taskParserService.parseTask(request);
    }

    @PostMapping("/tasks/{id}/breakdown")
    public TaskBreakdownResponse breakDownTask(@PathVariable Long id) {
        Task task = taskService.getTaskById(id);
        List<String> suggestions = taskBreakdownService.breakDownTask(task);
        return new TaskBreakdownResponse(suggestions);
    }

    @PostMapping("/plan-day")
    public PlanDayResponse planDay(@RequestBody(required = false) PlanDayRequest request) {
        return dayPlannerService.planDay(request);
    }
}
