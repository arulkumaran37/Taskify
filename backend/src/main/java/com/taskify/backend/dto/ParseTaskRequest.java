package com.taskify.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public class ParseTaskRequest {

    @NotBlank(message = "Task text is required")
    @Size(max = 300, message = "Task text must be 300 characters or fewer")
    private String text;

    private String currentDateTime;

    private String timeZone;

    private List<String> categories;

    public ParseTaskRequest() {
    }

    public ParseTaskRequest(String text, String currentDateTime, String timeZone, List<String> categories) {
        this.text = text;
        this.currentDateTime = currentDateTime;
        this.timeZone = timeZone;
        this.categories = categories;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public String getCurrentDateTime() {
        return currentDateTime;
    }

    public void setCurrentDateTime(String currentDateTime) {
        this.currentDateTime = currentDateTime;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public void setTimeZone(String timeZone) {
        this.timeZone = timeZone;
    }

    public List<String> getCategories() {
        return categories;
    }

    public void setCategories(List<String> categories) {
        this.categories = categories;
    }
}
