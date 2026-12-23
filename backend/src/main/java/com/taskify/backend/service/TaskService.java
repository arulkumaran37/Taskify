package com.taskify.backend.service;

import com.taskify.backend.dto.TaskRequest;
import com.taskify.backend.exception.ResourceNotFoundException;
import com.taskify.backend.model.Subtask;
import com.taskify.backend.model.Task;
import com.taskify.backend.repository.SubtaskRepository;
import com.taskify.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final SubtaskRepository subtaskRepository;

    public TaskService(TaskRepository taskRepository, SubtaskRepository subtaskRepository) {
        this.taskRepository = taskRepository;
        this.subtaskRepository = subtaskRepository;
    }

    @Transactional(readOnly = true)
    public List<Task> getTasks(String status, Boolean important, String category, String search) {
        String normalizedStatus = (status == null || status.isBlank()) ? null : status.trim();
        String normalizedCategory = (category == null || category.isBlank()) ? null : category.trim();
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        return taskRepository.searchTasks(normalizedStatus, important, normalizedCategory, normalizedSearch);
    }

    @Transactional(readOnly = true)
    public List<Task> getTrashTasks() {
        return taskRepository.findByDeletedTrueOrderByDeletedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<String> getCategories() {
        return taskRepository.findDistinctCategories();
    }

    @Transactional(readOnly = true)
    public Task getTaskById(Long id) {
        return taskRepository.findByIdWithSubtasks(id)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + id));
    }

    @Transactional
    public Task createTask(TaskRequest request) {
        Task task = new Task();
        applyRequest(task, request);
        task.setNotified(Boolean.TRUE.equals(request.getNotified()));
        task.setDeleted(false);
        task.setDeletedAt(null);
        return taskRepository.save(task);
    }

    @Transactional
    public Task updateTask(Long id, TaskRequest request) {
        Task existing = getTaskById(id);
        boolean dueChanged = !Objects.equals(existing.getDueDate(), request.getDueDate())
            || !Objects.equals(existing.getDueTime(), request.getDueTime());
        applyRequest(existing, request);
        if (dueChanged) {
            existing.setNotified(false);
        } else if (request.getNotified() != null) {
            existing.setNotified(request.getNotified());
        }
        return taskRepository.save(existing);
    }

    @Transactional
    public Task duplicateTask(Long id) {
        Task original = getTaskById(id);
        Task copy = new Task();
        copy.setTitle(truncateTitle(original.getTitle() + " (Copy)"));
        copy.setDescription(original.getDescription());
        copy.setStatus(original.getStatus());
        copy.setImportant(Boolean.TRUE.equals(original.getImportant()));
        copy.setCategory(original.getCategory());
        copy.setDueDate(original.getDueDate());
        copy.setDueTime(original.getDueTime());
        copy.setNotified(false);
        copy.setDeleted(false);
        copy.setDeletedAt(null);
        if ("Completed".equals(original.getStatus())) {
            copy.setCompletedAt(LocalDateTime.now());
        }

        List<Subtask> sourceSubtasks = original.getSubtasks();
        if (sourceSubtasks != null) {
            for (int i = 0; i < sourceSubtasks.size(); i++) {
                Subtask src = sourceSubtasks.get(i);
                copy.getSubtasks().add(new Subtask(copy, src.getTitle(), false, i));
            }
        }

        return taskRepository.save(copy);
    }

    @Transactional
    public Task toggleComplete(Long id) {
        Task task = getTaskById(id);
        boolean willComplete = !"Completed".equals(task.getStatus());
        task.setStatus(willComplete ? "Completed" : "Inprogress");
        task.setCompletedAt(willComplete ? LocalDateTime.now() : null);
        return taskRepository.save(task);
    }

    @Transactional
    public Task toggleImportant(Long id) {
        Task task = getTaskById(id);
        task.setImportant(!Boolean.TRUE.equals(task.getImportant()));
        return taskRepository.save(task);
    }

    @Transactional
    public Task markNotified(Long id) {
        Task task = getTaskById(id);
        task.setNotified(true);
        return taskRepository.save(task);
    }

    @Transactional
    public Task moveToTrash(Long id) {
        Task task = getTaskById(id);
        task.setDeleted(true);
        task.setDeletedAt(LocalDateTime.now());
        return taskRepository.save(task);
    }

    @Transactional
    public void clearCompletedTasks() {
        taskRepository.softDeleteByStatus("Completed", LocalDateTime.now());
    }

    @Transactional
    public Task restoreTask(Long id) {
        Task task = getTaskById(id);
        task.setDeleted(false);
        task.setDeletedAt(null);
        return taskRepository.save(task);
    }

    @Transactional
    public void restoreAllTrash() {
        taskRepository.restoreAllDeleted();
    }

    @Transactional
    public void permanentlyDeleteTask(Long id) {
        Task task = getTaskById(id);
        taskRepository.delete(task);
    }

    @Transactional
    public void emptyTrash() {
        subtaskRepository.deleteByTaskDeletedTrue();
        taskRepository.deleteAllDeleted();
    }

    private String truncateTitle(String value) {
        return value.length() > 200 ? value.substring(0, 200).trim() : value;
    }

    private void applyRequest(Task task, TaskRequest request) {
        task.setTitle(request.getTitle().trim());
        task.setDescription(
            request.getDescription() != null ? request.getDescription().trim() : null
        );
        String nextStatus =
            request.getStatus() != null && !request.getStatus().isBlank()
                ? request.getStatus()
                : "Inprogress";
        task.setStatus(nextStatus);
        if ("Completed".equals(nextStatus)) {
            if (task.getCompletedAt() == null) {
                task.setCompletedAt(LocalDateTime.now());
            }
        } else {
            task.setCompletedAt(null);
        }
        task.setImportant(Boolean.TRUE.equals(request.getImportant()));
        String category = request.getCategory();
        task.setCategory(category != null && !category.isBlank() ? category.trim() : null);
        task.setDueDate(request.getDueDate());
        task.setDueTime(request.getDueTime());
    }
}
