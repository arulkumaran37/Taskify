package com.taskify.backend.dto;

public class PlanDayRequest {

    private String currentDateTime;
    private String timeZone;

    public PlanDayRequest() {
    }

    public PlanDayRequest(String currentDateTime, String timeZone) {
        this.currentDateTime = currentDateTime;
        this.timeZone = timeZone;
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
}
