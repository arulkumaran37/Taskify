package com.taskify.backend.dto;

public class ParsedTaskResponse {

    private String title;
    private String description;
    private String category;
    private boolean important;
    private String dueDate;
    private String dueTime;

    public ParsedTaskResponse() {
    }

    public ParsedTaskResponse(
        String title,
        String description,
        String category,
        boolean important,
        String dueDate,
        String dueTime
    ) {
        this.title = title;
        this.description = description;
        this.category = category;
        this.important = important;
        this.dueDate = dueDate;
        this.dueTime = dueTime;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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
}
