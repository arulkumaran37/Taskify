package com.taskify.backend.service.ai;

import com.taskify.backend.dto.PlanDayRequest;
import com.taskify.backend.dto.PlanDayResponse;

public interface DayPlannerService {

    PlanDayResponse planDay(PlanDayRequest request);
}
