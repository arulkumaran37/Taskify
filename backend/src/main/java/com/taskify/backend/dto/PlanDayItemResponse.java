package com.taskify.backend.dto;

public class PlanDayItemResponse {

    private Long taskId;
    private String title;
    private String category;
    private boolean important;
    private String dueDate;
    private String dueTime;
    private boolean overdue;
    private String reason;

    public PlanDayItemResponse() {
    }

    public PlanDayItemResponse(
        Long taskId,
        String title,
        String category,
        boolean important,
        String dueDate,
        String dueTime,
        boolean overdue,
        String reason
    ) {
        this.taskId = taskId;
        this.title = title;
        this.category = category;
        this.important = important;
        this.dueDate = dueDate;
        this.dueTime = dueTime;
        this.overdue = overdue;
        this.reason = reason;
    }

    public Long getTaskId() {
        return taskId;
    }

    public void setTaskId(Long taskId) {
        this.taskId = taskId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public boolean isImportant() {
        return important;
    }

    public void setImportant(boolean important) {
        this.important = important;
    }

    public String getDueDate() {
        return dueDate;
    }

    public void setDueDate(String dueDate) {
        this.dueDate = dueDate;
    }

    public String getDueTime() {
        return dueTime;
    }

    public void setDueTime(String dueTime) {
        this.dueTime = dueTime;
    }

    public boolean isOverdue() {
        return overdue;
    }

    public void setOverdue(boolean overdue) {
        this.overdue = overdue;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
