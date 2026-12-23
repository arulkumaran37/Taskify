package com.taskify.backend.dto;

import java.util.List;

public class PlanDayResponse {

    private List<PlanDayItemResponse> items;
    private String message;

    public PlanDayResponse() {
    }

    public PlanDayResponse(List<PlanDayItemResponse> items, String message) {
        this.items = items;
        this.message = message;
    }

    public List<PlanDayItemResponse> getItems() {
        return items;
    }

    public void setItems(List<PlanDayItemResponse> items) {
        this.items = items;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
