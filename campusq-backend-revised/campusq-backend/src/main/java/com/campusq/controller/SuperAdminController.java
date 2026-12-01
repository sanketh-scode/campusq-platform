package com.campusq.controller;

import com.campusq.dto.request.CollegeAdminCreationRequest;
import com.campusq.dto.request.CollegeAdminUpdateRequest;
import com.campusq.dto.request.CollegeCreateRequest;
import com.campusq.dto.request.CollegeUpdateRequest;
import com.campusq.dto.response.AuditLogResponse;
import com.campusq.dto.response.CollegeAdminCreationResponse;
import com.campusq.dto.response.CollegeResponse;
import com.campusq.dto.response.SuperAdminAnalyticsResponse;
import com.campusq.service.AdminManagementService;
import com.campusq.service.AuditLogService;
import com.campusq.service.CollegeAdminService;
import com.campusq.service.CollegeService;
import com.campusq.service.CustomUserDetailsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/super-admin")
public class SuperAdminController {

    private final CollegeAdminService collegeAdminService;
    private final CollegeService collegeService;
    private final AdminManagementService adminManagementService;
    private final AuditLogService auditLogService;
    private final CustomUserDetailsService userDetailsService;

    public SuperAdminController(
            CollegeAdminService collegeAdminService,
            CollegeService collegeService,
            AdminManagementService adminManagementService,
            AuditLogService auditLogService,
            CustomUserDetailsService userDetailsService) {

        this.collegeAdminService = collegeAdminService;
        this.collegeService = collegeService;
        this.adminManagementService = adminManagementService;
        this.auditLogService = auditLogService;
        this.userDetailsService = userDetailsService;
    }

    @GetMapping("/analytics")
    public ResponseEntity<SuperAdminAnalyticsResponse> getPlatformAnalytics() {
        return ResponseEntity.ok(adminManagementService.getSuperAdminAnalytics());
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLogResponse>> getPlatformAuditLogs() {
        return ResponseEntity.ok(auditLogService.getAllLogsForSuperAdmin());
    }

    @PostMapping("/colleges")
    public ResponseEntity<CollegeResponse> createCollege(
            @Valid @RequestBody CollegeCreateRequest request,
            Authentication authentication) {
        CollegeResponse res = collegeService.createCollege(request);
        auditLogService.record(
                authentication != null ? authentication.getName() : "superadmin",
                "SUPER_ADMIN",
                res.getId(),
                "COLLEGE_CREATED",
                "COLLEGE",
                res.getId(),
                "Created college " + res.getCollegeName() + " (" + res.getCollegeCode() + ")"
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping("/colleges")
    public ResponseEntity<List<CollegeResponse>> getAllColleges() {
        return ResponseEntity.ok(collegeService.getAllColleges());
    }

    @PutMapping("/colleges/{collegeId}")
    public ResponseEntity<CollegeResponse> updateCollege(
            @PathVariable Long collegeId,
            @Valid @RequestBody CollegeUpdateRequest request,
            Authentication authentication) {
        CollegeResponse res = collegeService.updateCollege(collegeId, request);
        auditLogService.record(
                authentication != null ? authentication.getName() : "superadmin",
                "SUPER_ADMIN",
                res.getId(),
                "COLLEGE_UPDATED",
                "COLLEGE",
                res.getId(),
                "Updated college " + res.getCollegeName() + " (" + res.getCollegeCode() + "), active=" + res.isActive()
        );
        return ResponseEntity.ok(res);
    }

    @PostMapping("/admins")
    public ResponseEntity<CollegeAdminCreationResponse> createCollegeAdmin(
            @Valid @RequestBody CollegeAdminCreationRequest request,
            Authentication authentication) {
        CollegeAdminCreationResponse res = collegeAdminService.createCollegeAdmin(request);
        auditLogService.record(
                authentication != null ? authentication.getName() : "superadmin",
                "SUPER_ADMIN",
                null,
                "COLLEGE_ADMIN_CREATED",
                "USER",
                res.getId(),
                "Assigned College Admin " + res.getEmail() + " to " + res.getCollegeCode()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping("/admins")
    public ResponseEntity<List<CollegeAdminCreationResponse>> getAllCollegeAdmins() {
        return ResponseEntity.ok(collegeAdminService.getAllCollegeAdmins());
    }

    @PutMapping("/admins/{adminId}")
    public ResponseEntity<CollegeAdminCreationResponse> updateCollegeAdmin(
            @PathVariable Long adminId,
            @Valid @RequestBody CollegeAdminUpdateRequest request,
            Authentication authentication) {
        CollegeAdminCreationResponse res = collegeAdminService.updateCollegeAdmin(adminId, request);
        userDetailsService.evictUser(res.getEmail());
        auditLogService.record(
                authentication != null ? authentication.getName() : "superadmin",
                "SUPER_ADMIN",
                null,
                "COLLEGE_ADMIN_UPDATED",
                "USER",
                res.getId(),
                "Updated College Admin " + res.getEmail() + " (" + res.getCollegeCode() + "), active=" + res.isActive()
        );
        return ResponseEntity.ok(res);
    }

    @DeleteMapping("/admins/{adminId}")
    public ResponseEntity<Void> deactivateCollegeAdmin(
            @PathVariable Long adminId,
            Authentication authentication) {
        collegeAdminService.deactivateCollegeAdmin(adminId);
        userDetailsService.evictAll();
        auditLogService.record(
                authentication != null ? authentication.getName() : "superadmin",
                "SUPER_ADMIN",
                null,
                "COLLEGE_ADMIN_DEACTIVATED",
                "USER",
                adminId,
                "Deactivated College Admin #" + adminId
        );
        return ResponseEntity.noContent().build();
    }
}
