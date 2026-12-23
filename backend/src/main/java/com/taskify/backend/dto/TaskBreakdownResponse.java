package com.taskify.backend.dto;

import java.util.List;

public class TaskBreakdownResponse {

    private List<String> subtasks;

    public TaskBreakdownResponse() {
    }

    public TaskBreakdownResponse(List<String> subtasks) {
        this.subtasks = subtasks;
    }

    public List<String> getSubtasks() {
        return subtasks;
    }

    public void setSubtasks(List<String> subtasks) {
        this.subtasks = subtasks;
    }
}
