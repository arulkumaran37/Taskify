package com.taskify.backend.controller;

import com.taskify.backend.dto.TaskRequest;
import com.taskify.backend.model.Task;
import com.taskify.backend.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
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
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<Task> getTasks(
        @RequestParam(required = false) String status,
        @RequestParam(required = false) Boolean important,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String search
    ) {
        return taskService.getTasks(status, important, category, search);
    }

    @GetMapping("/trash")
    public List<Task> getTrashTasks() {
        return taskService.getTrashTasks();
    }

    @GetMapping("/categories")
    public List<String> getCategories() {
        return taskService.getCategories();
    }

    @GetMapping("/{id}")
    public Task getTaskById(@PathVariable Long id) {
        return taskService.getTaskById(id);
    }

    @PostMapping
    public ResponseEntity<Task> createTask(@Valid @RequestBody TaskRequest request) {
        Task created = taskService.createTask(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public Task updateTask(
        @PathVariable Long id,
        @Valid @RequestBody TaskRequest request
    ) {
        return taskService.updateTask(id, request);
    }

    @PostMapping("/{id}/duplicate")
    public ResponseEntity<Task> duplicateTask(@PathVariable Long id) {
        Task copy = taskService.duplicateTask(id);
        return ResponseEntity.status(HttpStatus.CREATED).body(copy);
    }

    @PatchMapping("/{id}/toggle-complete")
    public Task toggleComplete(@PathVariable Long id) {
        return taskService.toggleComplete(id);
    }

    @PatchMapping("/{id}/toggle-important")
    public Task toggleImportant(@PathVariable Long id) {
        return taskService.toggleImportant(id);
    }

    @PatchMapping("/{id}/mark-notified")
    public Task markNotified(@PathVariable Long id) {
        return taskService.markNotified(id);
    }

    @PatchMapping("/{id}/restore")
    public Task restoreTask(@PathVariable Long id) {
        return taskService.restoreTask(id);
    }

    @PatchMapping("/trash/restore-all")
    public ResponseEntity<Void> restoreAllTrash() {
        taskService.restoreAllTrash();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public Task moveToTrash(@PathVariable Long id) {
        return taskService.moveToTrash(id);
    }

    @DeleteMapping("/completed")
    public ResponseEntity<Void> clearCompletedTasks() {
        taskService.clearCompletedTasks();
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<Void> permanentlyDeleteTask(@PathVariable Long id) {
        taskService.permanentlyDeleteTask(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/trash")
    public ResponseEntity<Void> emptyTrash() {
        taskService.emptyTrash();
        return ResponseEntity.noContent().build();
    }
}
