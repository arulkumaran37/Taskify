package com.taskify.backend.controller;

import com.taskify.backend.dto.SaveSubtasksRequest;
import com.taskify.backend.dto.SubtaskPatchRequest;
import com.taskify.backend.dto.SubtaskRequest;
import com.taskify.backend.model.Subtask;
import com.taskify.backend.service.SubtaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/tasks/{taskId}/subtasks")
public class SubtaskController {

    private final SubtaskService subtaskService;

    public SubtaskController(SubtaskService subtaskService) {
        this.subtaskService = subtaskService;
    }

    @PostMapping
    public ResponseEntity<Subtask> addSubtask(
        @PathVariable Long taskId,
        @Valid @RequestBody SubtaskRequest request
    ) {
        Subtask created = subtaskService.addSubtask(taskId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping
    public List<Subtask> saveSubtasks(
        @PathVariable Long taskId,
        @RequestParam(defaultValue = "replace") String mode,
        @Valid @RequestBody SaveSubtasksRequest request
    ) {
        return subtaskService.saveSubtasks(taskId, request.getTitles(), mode);
    }

    @PatchMapping("/{subtaskId}")
    public Subtask updateSubtask(
        @PathVariable Long taskId,
        @PathVariable Long subtaskId,
        @Valid @RequestBody SubtaskPatchRequest request
    ) {
        return subtaskService.updateSubtask(taskId, subtaskId, request);
    }

    @DeleteMapping("/{subtaskId}")
    public ResponseEntity<Void> deleteSubtask(
        @PathVariable Long taskId,
        @PathVariable Long subtaskId
    ) {
        subtaskService.deleteSubtask(taskId, subtaskId);
        return ResponseEntity.noContent().build();
    }
}
