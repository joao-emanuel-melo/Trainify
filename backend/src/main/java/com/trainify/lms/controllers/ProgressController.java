package com.trainify.lms.controllers;

import com.trainify.lms.dto.HeartbeatRequest;
import com.trainify.lms.services.ProgressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/progress")
@RequiredArgsConstructor
public class ProgressController {

    private final ProgressService progressService;

    @PostMapping("/enrollments/{enrollmentId}/lessons/{lessonId}/heartbeat")
    @PreAuthorize("isAuthenticated()") // Regra poderia ser mais restritiva, ex: verificar se o aluno é dono do enrollment
    public ResponseEntity<Void> heartbeat(
            @PathVariable UUID enrollmentId,
            @PathVariable UUID lessonId,
            @Valid @RequestBody HeartbeatRequest request) {
        
        progressService.recordHeartbeat(enrollmentId, lessonId, request);
        return ResponseEntity.ok().build();
    }
}
