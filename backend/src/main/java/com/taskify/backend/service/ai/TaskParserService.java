package com.taskify.backend.service.ai;

import com.taskify.backend.dto.ParseTaskRequest;
import com.taskify.backend.dto.ParsedTaskResponse;

public interface TaskParserService {

    ParsedTaskResponse parseTask(ParseTaskRequest request);
}
