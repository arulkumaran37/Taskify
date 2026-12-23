package com.taskify.backend.config;

import com.taskify.backend.model.Task;
import com.taskify.backend.repository.TaskRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final TaskRepository taskRepository;

    public DataSeeder(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    @Override
    public void run(String... args) {
        if (taskRepository.count() > 0) {
            return;
        }

        LocalDate today = LocalDate.now();

        List<Task> sampleTasks = List.of(
            buildTask(
                "Prepare Project Demo Presentation",
                "Outline key features, add screenshots, and practice a 5-minute walkthrough for the review.",
                "Work",
                "Inprogress",
                true,
                today.plusDays(1),
                LocalTime.of(11, 0)
            ),
            buildTask(
                "Practice Spring Boot REST APIs",
                "Review CRUD endpoints, validation, and database queries using Postman.",
                "Study",
                "Inprogress",
                true,
                today.plusDays(2),
                LocalTime.of(19, 0)
            ),
            buildTask(
                "Plan Weekend Trip Itinerary",
                "Check travel options, list a few places to visit, and pack essentials ahead of time.",
                "Personal",
                "Inprogress",
                false,
                today.plusDays(3),
                LocalTime.of(18, 0)
            ),
            buildTask(
                "Go for a 30-Minute Evening Walk",
                "Step away from the screen, walk around the park, and do a quick stretch afterward.",
                "Health",
                "Inprogress",
                false,
                today.plusDays(1),
                LocalTime.of(17, 30)
            ),
            buildTask(
                "Review Monthly Budget & Savings",
                "Check this month's expenses, cancel unused subscriptions, and update savings goals.",
                "Finance",
                "Completed",
                false,
                today.minusDays(1),
                LocalTime.of(15, 0)
            ),
            buildTask(
                "Buy Weekly Groceries",
                "Pick up fresh vegetables, fruit, milk, and breakfast essentials for the week.",
                "Errands",
                "Inprogress",
                false,
                today.plusDays(2),
                LocalTime.of(16, 30)
            )
        );

        taskRepository.saveAll(sampleTasks);
    }

    private Task buildTask(
        String title,
        String description,
        String category,
        String status,
        boolean important,
        LocalDate dueDate,
        LocalTime dueTime
    ) {
        Task task = new Task();
        task.setTitle(title);
        task.setDescription(description);
        task.setCategory(category);
        task.setStatus(status);
        task.setImportant(important);
        task.setDueDate(dueDate);
        task.setDueTime(dueTime);
        boolean isCompleted = "Completed".equals(status);
        task.setNotified(isCompleted);
        if (isCompleted) {
            task.setCompletedAt(LocalDateTime.now().minusDays(1));
        }
        return task;
    }
}
