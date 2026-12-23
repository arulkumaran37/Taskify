package com.taskify.backend.repository;

import com.taskify.backend.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {

    @Query("""
        SELECT DISTINCT t FROM Task t
        LEFT JOIN FETCH t.subtasks
        WHERE (t.deleted = false OR t.deleted IS NULL)
          AND (:status IS NULL OR t.status = :status)
          AND (:important IS NULL OR t.important = :important)
          AND (:category IS NULL OR LOWER(t.category) = LOWER(:category))
          AND (
            :search IS NULL
            OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(COALESCE(t.description, '')) LIKE LOWER(CONCAT('%', :search, '%'))
          )
        ORDER BY t.createdAt DESC
    """)
    List<Task> searchTasks(
        @Param("status") String status,
        @Param("important") Boolean important,
        @Param("category") String category,
        @Param("search") String search
    );

    @Query("""
        SELECT DISTINCT t FROM Task t
        LEFT JOIN FETCH t.subtasks
        WHERE t.id = :id
    """)
    Optional<Task> findByIdWithSubtasks(@Param("id") Long id);

    @Query("""
        SELECT DISTINCT t.category FROM Task t
        WHERE (t.deleted = false OR t.deleted IS NULL)
          AND t.category IS NOT NULL
          AND TRIM(t.category) <> ''
        ORDER BY t.category ASC
    """)
    List<String> findDistinctCategories();

    @Query("""
        SELECT DISTINCT t FROM Task t
        LEFT JOIN FETCH t.subtasks
        WHERE t.deleted = true
        ORDER BY t.deletedAt DESC
    """)
    List<Task> findByDeletedTrueOrderByDeletedAtDesc();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Task t
        SET t.deleted = true, t.deletedAt = :now
        WHERE t.status = :status AND (t.deleted = false OR t.deleted IS NULL)
    """)
    int softDeleteByStatus(@Param("status") String status, @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Task t SET t.deleted = false, t.deletedAt = NULL WHERE t.deleted = true")
    int restoreAllDeleted();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Task t WHERE t.deleted = true")
    int deleteAllDeleted();
}
