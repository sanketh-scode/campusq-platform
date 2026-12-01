package com.campusq.service;

import com.campusq.dto.response.AuditLogResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.AuditLog;
import com.campusq.enums.Role;
import com.campusq.exception.BadRequestException;
import com.campusq.exception.ForbiddenException;
import com.campusq.exception.ResourceNotFoundException;
import com.campusq.repository.AuditLogRepository;
import com.campusq.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditLogService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void record(
            String actorEmail,
            String actorRole,
            Long collegeId,
            String action,
            String targetType,
            Long targetId,
            String details) {

        AuditLog entry = new AuditLog();
        entry.setActorEmail(truncate(actorEmail != null ? actorEmail : "system", 150));
        entry.setActorRole(truncate(actorRole != null ? actorRole : "SYSTEM", 30));
        entry.setCollegeId(collegeId);
        entry.setAction(truncate(action != null ? action : "UNKNOWN", 80));
        entry.setTargetType(truncate(targetType != null ? targetType : "UNKNOWN", 50));
        entry.setTargetId(targetId);
        entry.setDetails(truncate(details, 500));
        auditLogRepository.save(entry);
    }

    private String truncate(String val, int maxLen) {
        if (val == null) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getLogsForCollegeAdmin(String adminEmail) {
        AppUser admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Admin account not found"));

        if (admin.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only college admins can view college audit logs");
        }
        if (admin.getCollege() == null) {
            throw new BadRequestException("Admin is not assigned to a college");
        }

        return auditLogRepository.findTop100ByCollegeIdOrderByCreatedAtDesc(admin.getCollege().getId())
                .stream()
                .map(this::mapResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getAllLogsForSuperAdmin() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc()
                .stream()
                .map(this::mapResponse)
                .toList();
    }

    private AuditLogResponse mapResponse(AuditLog log) {
        AuditLogResponse response = new AuditLogResponse();
        response.setId(log.getId());
        response.setActorEmail(log.getActorEmail());
        response.setActorRole(log.getActorRole());
        response.setCollegeId(log.getCollegeId());
        response.setAction(log.getAction());
        response.setTargetType(log.getTargetType());
        response.setTargetId(log.getTargetId());
        response.setDetails(log.getDetails());
        response.setCreatedAt(log.getCreatedAt());
        return response;
    }
}
