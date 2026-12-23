package com.taskify.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class SaveSubtasksRequest {

    @NotNull(message = "Subtasks list is required")
    @Size(max = 20, message = "At most 20 subtasks can be saved at once")
    private List<String> titles;

    public SaveSubtasksRequest() {
    }

    public SaveSubtasksRequest(List<String> titles) {
        this.titles = titles;
    }

    public List<String> getTitles() {
        return titles;
    }

    public void setTitles(List<String> titles) {
        this.titles = titles;
    }
}
