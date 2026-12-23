package com.taskify.backend.dto;

import jakarta.validation.constraints.Size;

public class SubtaskPatchRequest {

    @Size(max = 120, message = "Subtask title must be 120 characters or fewer")
    private String title;

    private Boolean done;

    public SubtaskPatchRequest() {
    }

    public SubtaskPatchRequest(String title, Boolean done) {
        this.title = title;
        this.done = done;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public Boolean getDone() {
        return done;
    }

    public void setDone(Boolean done) {
        this.done = done;
    }
}
