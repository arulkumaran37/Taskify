package com.taskify.backend.service.ai;

import com.taskify.backend.model.Task;

import java.util.List;

public interface TaskBreakdownService {

    List<String> breakDownTask(Task task);
}
