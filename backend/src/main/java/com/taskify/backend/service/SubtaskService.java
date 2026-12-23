package com.taskify.backend.service;

import com.taskify.backend.dto.SubtaskPatchRequest;
import com.taskify.backend.dto.SubtaskRequest;
import com.taskify.backend.exception.ResourceNotFoundException;
import com.taskify.backend.model.Subtask;
import com.taskify.backend.model.Task;
import com.taskify.backend.repository.SubtaskRepository;
import com.taskify.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class SubtaskService {

    public static final int MAX_SUBTASK_TITLE_LENGTH = 120;

    private final TaskRepository taskRepository;
    private final SubtaskRepository subtaskRepository;

    public SubtaskService(TaskRepository taskRepository, SubtaskRepository subtaskRepository) {
        this.taskRepository = taskRepository;
        this.subtaskRepository = subtaskRepository;
    }

    @Transactional
    public Subtask addSubtask(Long taskId, SubtaskRequest request) {
        Task task = getTaskOrThrow(taskId);
        String title = validateTitle(request.getTitle());
        int nextPosition = subtaskRepository.findMaxPositionByTaskId(taskId) + 1;
        boolean done = Boolean.TRUE.equals(request.getDone());

        Subtask subtask = new Subtask(task, title, done, nextPosition);
        return subtaskRepository.save(subtask);
    }

    @Transactional
    public Subtask updateSubtask(Long taskId, Long subtaskId, SubtaskPatchRequest request) {
        // Verify ownership: subtask must belong to the task in the URL.
        Subtask subtask = subtaskRepository.findByIdAndTaskId(subtaskId, taskId)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Subtask not found with id " + subtaskId + " for task " + taskId
            ));

        if (request.getTitle() != null) {
            subtask.setTitle(validateTitle(request.getTitle()));
        }
        if (request.getDone() != null) {
            subtask.setDone(request.getDone());
        }
        // Intentionally never auto-completes the parent task.
        return subtaskRepository.save(subtask);
    }

    @Transactional
    public void deleteSubtask(Long taskId, Long subtaskId) {
        Subtask subtask = subtaskRepository.findByIdAndTaskId(subtaskId, taskId)
            .orElseThrow(() -> new ResourceNotFoundException(
                "Subtask not found with id " + subtaskId + " for task " + taskId
            ));
        subtaskRepository.delete(subtask);
    }

    @Transactional
    public List<Subtask> saveSubtasks(Long taskId, List<String> rawTitles, String mode) {
        if (!"replace".equalsIgnoreCase(mode) && !"append".equalsIgnoreCase(mode)) {
            throw new IllegalArgumentException("Mode must be 'replace' or 'append'.");
        }

        Task task = getTaskOrThrow(taskId);
        List<String> cleanedTitles = cleanTitles(rawTitles);
        if (cleanedTitles.isEmpty()) {
            throw new IllegalArgumentException("At least one non-empty subtask is required.");
        }

        int startPosition = 0;
        if ("replace".equalsIgnoreCase(mode)) {
            task.getSubtasks().clear();
            taskRepository.flush();
        } else {
            startPosition = subtaskRepository.findMaxPositionByTaskId(taskId) + 1;
        }

        List<Subtask> created = new ArrayList<>();
        for (int i = 0; i < cleanedTitles.size(); i++) {
            Subtask subtask = new Subtask(task, cleanedTitles.get(i), false, startPosition + i);
            task.getSubtasks().add(subtask);
            created.add(subtask);
        }
        taskRepository.saveAndFlush(task);
        return subtaskRepository.findByTaskIdOrderByPositionAscIdAsc(taskId);
    }

    private Task getTaskOrThrow(Long taskId) {
        return taskRepository.findByIdWithSubtasks(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));
    }

    private String validateTitle(String rawTitle) {
        if (rawTitle == null) {
            throw new IllegalArgumentException("Subtask title is required.");
        }
        String normalized = rawTitle.replaceAll("\\s+", " ").trim();
        if (normalized.isEmpty()) {
            throw new IllegalArgumentException("Subtask title cannot be blank.");
        }
        if (normalized.length() > MAX_SUBTASK_TITLE_LENGTH) {
            throw new IllegalArgumentException(
                "Subtask title must be " + MAX_SUBTASK_TITLE_LENGTH + " characters or fewer."
            );
        }
        return normalized;
    }

    private List<String> cleanTitles(List<String> rawTitles) {
        if (rawTitles == null) {
            return List.of();
        }
        Set<String> seen = new LinkedHashSet<>();
        List<String> result = new ArrayList<>();
        for (String raw : rawTitles) {
            if (raw == null) continue;
            String normalized = raw.replaceAll("\\s+", " ").trim();
            if (normalized.isEmpty()) continue;
            if (normalized.length() > MAX_SUBTASK_TITLE_LENGTH) {
                throw new IllegalArgumentException(
                    "Each subtask title must be " + MAX_SUBTASK_TITLE_LENGTH + " characters or fewer."
                );
            }
            String key = normalized.toLowerCase(Locale.ENGLISH);
            if (seen.add(key)) {
                result.add(normalized);
            }
        }
        return result;
    }
}
