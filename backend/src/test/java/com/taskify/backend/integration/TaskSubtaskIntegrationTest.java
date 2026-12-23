package com.taskify.backend.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.taskify.backend.model.Subtask;
import com.taskify.backend.model.Task;
import com.taskify.backend.repository.SubtaskRepository;
import com.taskify.backend.repository.TaskRepository;
import com.taskify.backend.service.ai.TaskBreakdownService;
import com.taskify.backend.service.ai.TaskParserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(locations = "classpath:application-test.properties")
class TaskSubtaskIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private SubtaskRepository subtaskRepository;

    @MockitoBean
    private TaskParserService taskParserService;

    @MockitoBean
    private TaskBreakdownService taskBreakdownService;

    @BeforeEach
    void cleanDb() {
        subtaskRepository.deleteAll();
        taskRepository.deleteAll();
    }

    @Test
    void loadsTasksWithSubtasksWithoutLazyInitOrJsonRecursion() throws Exception {
        Task task = new Task();
        task.setTitle("Prepare Demo");
        task.setStatus("Inprogress");
        task.getSubtasks().add(new Subtask(task, "Draft outline", true, 0));
        task.getSubtasks().add(new Subtask(task, "Build slides", false, 1));
        taskRepository.save(task);

        // open-in-view is false and this test is not @Transactional:
        // JSON serialization happens strictly after the repository/service transaction ends.
        mockMvc.perform(get("/api/tasks"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].subtasks.length()").value(2))
            .andExpect(jsonPath("$[0].subtasks[0].title").value("Draft outline"))
            .andExpect(jsonPath("$[0].subtasks[0].done").value(true))
            .andExpect(jsonPath("$[0].subtasks[1].title").value("Build slides"))
            .andExpect(jsonPath("$[0].subtasks[0].task").doesNotExist());

        mockMvc.perform(get("/api/tasks/" + task.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.subtasks.length()").value(2));
    }

    @Test
    void tickingAllSubtasksDoesNotAutoCompleteParentTask() throws Exception {
        Task task = new Task();
        task.setTitle("Ship feature");
        task.setStatus("Inprogress");
        task = taskRepository.save(task);

        MvcResult addResult = mockMvc.perform(post("/api/tasks/" + task.getId() + "/subtasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Write code\"}"))
            .andExpect(status().isCreated())
            .andReturn();
        Long subtaskId = objectMapper.readTree(addResult.getResponse().getContentAsString())
            .get("id").asLong();

        mockMvc.perform(patch("/api/tasks/" + task.getId() + "/subtasks/" + subtaskId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"done\":true}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.done").value(true));

        mockMvc.perform(get("/api/tasks/" + task.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("Inprogress"))
            .andExpect(jsonPath("$.subtasks[0].done").value(true));
    }

    @Test
    void validatesBlankTitlesMaxLengthAndSubtaskOwnership() throws Exception {
        Task taskA = new Task();
        taskA.setTitle("Task A");
        taskA = taskRepository.save(taskA);

        Task taskB = new Task();
        taskB.setTitle("Task B");
        taskB = taskRepository.save(taskB);

        // Blank title rejected on add
        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/subtasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"   \"}"))
            .andExpect(status().isBadRequest());

        // Over 120 chars rejected on add
        String tooLong = "x".repeat(121);
        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/subtasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"" + tooLong + "\"}"))
            .andExpect(status().isBadRequest());

        // Create valid subtask under taskA
        MvcResult created = mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/subtasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Owned by A\"}"))
            .andExpect(status().isCreated())
            .andReturn();
        Long subtaskId = objectMapper.readTree(created.getResponse().getContentAsString())
            .get("id").asLong();

        // Blank rename rejected
        mockMvc.perform(patch("/api/tasks/" + taskA.getId() + "/subtasks/" + subtaskId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"   \"}"))
            .andExpect(status().isBadRequest());

        // Modifying taskA's subtask through taskB's URL returns 404
        mockMvc.perform(patch("/api/tasks/" + taskB.getId() + "/subtasks/" + subtaskId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"done\":true}"))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/tasks/" + taskB.getId() + "/subtasks/" + subtaskId))
            .andExpect(status().isNotFound());
    }

    @Test
    void duplicateCopiesSubtasksAsNotDone() throws Exception {
        Task task = new Task();
        task.setTitle("Original");
        task.setStatus("Inprogress");
        task.getSubtasks().add(new Subtask(task, "Step one", true, 0));
        task.getSubtasks().add(new Subtask(task, "Step two", true, 1));
        task = taskRepository.save(task);

        MvcResult result = mockMvc.perform(post("/api/tasks/" + task.getId() + "/duplicate"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.title").value("Original (Copy)"))
            .andExpect(jsonPath("$.subtasks.length()").value(2))
            .andExpect(jsonPath("$.subtasks[0].title").value("Step one"))
            .andExpect(jsonPath("$.subtasks[0].done").value(false))
            .andExpect(jsonPath("$.subtasks[1].title").value("Step two"))
            .andExpect(jsonPath("$.subtasks[1].done").value(false))
            .andReturn();

        JsonNode copy = objectMapper.readTree(result.getResponse().getContentAsString());
        assertFalse(copy.get("subtasks").get(0).get("done").asBoolean());
        assertTrue(copy.get("id").asLong() != task.getId());
    }

    @Test
    void trashAndRestoreKeepSubtasksAndPermanentDeleteRemovesThem() throws Exception {
        Task task = new Task();
        task.setTitle("Trashable");
        task.getSubtasks().add(new Subtask(task, "Keep me", false, 0));
        task = taskRepository.save(task);

        // Move to trash -> subtasks remain
        mockMvc.perform(delete("/api/tasks/" + task.getId()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.deleted").value(true));
        assertEquals(1, subtaskRepository.count());

        mockMvc.perform(get("/api/tasks/trash"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].subtasks.length()").value(1));

        // Restore -> subtasks still present
        mockMvc.perform(patch("/api/tasks/" + task.getId() + "/restore"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.deleted").value(false))
            .andExpect(jsonPath("$.subtasks.length()").value(1));

        // Append & replace modes
        mockMvc.perform(put("/api/tasks/" + task.getId() + "/subtasks?mode=append")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"titles\":[\"Second step\"]}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(put("/api/tasks/" + task.getId() + "/subtasks?mode=replace")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"titles\":[\"Only step\"]}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].title").value("Only step"));

        // Permanent delete removes subtasks too
        mockMvc.perform(delete("/api/tasks/" + task.getId()))
            .andExpect(status().isOk());
        mockMvc.perform(delete("/api/tasks/" + task.getId() + "/permanent"))
            .andExpect(status().isNoContent());

        assertEquals(0, subtaskRepository.count());
        assertEquals(0, taskRepository.count());
    }

    @Test
    void emptyTrashDeletesSubtasksOfTrashedTasks() throws Exception {
        Task trashed = new Task();
        trashed.setTitle("Old trashed");
        trashed.getSubtasks().add(new Subtask(trashed, "Sub 1", false, 0));
        trashed = taskRepository.save(trashed);

        Task active = new Task();
        active.setTitle("Still active");
        active.getSubtasks().add(new Subtask(active, "Keep sub", false, 0));
        taskRepository.save(active);

        mockMvc.perform(delete("/api/tasks/" + trashed.getId()))
            .andExpect(status().isOk());

        mockMvc.perform(delete("/api/tasks/trash"))
            .andExpect(status().isNoContent());

        assertEquals(1, taskRepository.count());
        assertEquals(1, subtaskRepository.count());
    }
}
