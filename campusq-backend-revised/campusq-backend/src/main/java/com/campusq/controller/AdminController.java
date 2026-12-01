package com.campusq.controller;

import com.campusq.dto.request.ComplaintUpdateRequest;
import com.campusq.dto.request.UserStatusUpdateRequest;
import com.campusq.dto.response.AdminOverviewResponse;
import com.campusq.dto.response.AdminUserSummaryResponse;
import com.campusq.dto.response.AuditLogResponse;
import com.campusq.dto.response.ComplaintResponse;
import com.campusq.dto.response.VendorApprovalResponse;
import com.campusq.entity.AppUser;
import com.campusq.repository.UserRepository;
import com.campusq.service.AdminManagementService;
import com.campusq.service.AuditLogService;
import com.campusq.service.ComplaintService;
import com.campusq.service.CustomUserDetailsService;
import com.campusq.service.ReviewService;
import com.campusq.service.VendorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final VendorService vendorService;
    private final ComplaintService complaintService;
    private final AdminManagementService adminManagementService;
    private final AuditLogService auditLogService;
    private final ReviewService reviewService;
    private final UserRepository userRepository;
    private final CustomUserDetailsService userDetailsService;

    public AdminController(
            VendorService vendorService,
            ComplaintService complaintService,
            AdminManagementService adminManagementService,
            AuditLogService auditLogService,
            ReviewService reviewService,
            UserRepository userRepository,
            CustomUserDetailsService userDetailsService) {
        this.vendorService = vendorService;
        this.complaintService = complaintService;
        this.adminManagementService = adminManagementService;
        this.auditLogService = auditLogService;
        this.reviewService = reviewService;
        this.userRepository = userRepository;
        this.userDetailsService = userDetailsService;
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewResponse> getOverview(Authentication authentication) {
        return ResponseEntity.ok(adminManagementService.getCollegeOverview(authentication.getName()));
    }

    @GetMapping("/vendors")
    public ResponseEntity<List<VendorApprovalResponse>> getAllVendors(
            Authentication authentication) {
        return ResponseEntity.ok(
                reviewService.enrichVendorApprovals(vendorService.getAllVendorsForAdmin(authentication.getName()))
        );
    }

    @GetMapping("/vendors/pending")
    public ResponseEntity<List<VendorApprovalResponse>> getPendingVendors(
            Authentication authentication) {
        return ResponseEntity.ok(
                reviewService.enrichVendorApprovals(vendorService.getPendingVendors(authentication.getName()))
        );
    }

    @GetMapping("/vendors/approved")
    public ResponseEntity<List<VendorApprovalResponse>> getApprovedVendors(
            Authentication authentication) {
        return ResponseEntity.ok(
                reviewService.enrichVendorApprovals(vendorService.getApprovedVendors(authentication.getName()))
        );
    }

    @GetMapping("/vendors/{vendorId}")
    public ResponseEntity<VendorApprovalResponse> getVendorDetails(
            @PathVariable Long vendorId,
            Authentication authentication) {
        return ResponseEntity.ok(
                vendorService.getVendorDetailsForAdmin(vendorId, authentication.getName())
        );
    }

    @PutMapping("/vendors/{vendorId}/approve")
    public ResponseEntity<VendorApprovalResponse> approveVendor(
            @PathVariable Long vendorId,
            Authentication authentication) {
        VendorApprovalResponse res = vendorService.approveVendor(vendorId, authentication.getName());
        recordAdminAudit(authentication.getName(), "VENDOR_APPROVED", "VENDOR", vendorId, "Approved vendor " + res.getShopName());
        return ResponseEntity.ok(res);
    }

    @PutMapping("/vendors/{vendorId}/reject")
    public ResponseEntity<VendorApprovalResponse> rejectVendor(
            @PathVariable Long vendorId,
            Authentication authentication) {
        VendorApprovalResponse res = vendorService.rejectVendor(vendorId, authentication.getName());
        recordAdminAudit(authentication.getName(), "VENDOR_REJECTED", "VENDOR", vendorId, "Rejected vendor " + res.getShopName());
        return ResponseEntity.ok(res);
    }

    @DeleteMapping("/vendors/{vendorId}")
    public ResponseEntity<Void> deactivateVendor(
            @PathVariable Long vendorId,
            Authentication authentication) {
        vendorService.deactivateVendorByAdmin(vendorId, authentication.getName());
        userDetailsService.evictAll();
        recordAdminAudit(authentication.getName(), "VENDOR_DEACTIVATED", "VENDOR", vendorId, "Deactivated vendor #" + vendorId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<ComplaintResponse>> getCollegeComplaints(
            Authentication authentication) {
        return ResponseEntity.ok(
                complaintService.getCollegeComplaintsForAdmin(authentication.getName())
        );
    }

    @PutMapping("/complaints/{complaintId}")
    public ResponseEntity<ComplaintResponse> updateComplaint(
            @PathVariable Long complaintId,
            @Valid @RequestBody ComplaintUpdateRequest request,
            Authentication authentication) {
        ComplaintResponse res = complaintService.updateComplaintByAdmin(
                complaintId,
                authentication.getName(),
                request
        );
        recordAdminAudit(
                authentication.getName(),
                "COMPLAINT_UPDATED",
                "COMPLAINT",
                complaintId,
                "Marked complaint #" + complaintId + " as " + res.getStatus()
        );
        return ResponseEntity.ok(res);
    }

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserSummaryResponse>> getCollegeUsers(Authentication authentication) {
        return ResponseEntity.ok(adminManagementService.getCollegeUsers(authentication.getName()));
    }

    @PatchMapping("/users/{userId}/status")
    public ResponseEntity<AdminUserSummaryResponse> updateCollegeUserStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UserStatusUpdateRequest request,
            Authentication authentication) {
        AdminUserSummaryResponse res = adminManagementService.updateCollegeUserStatus(
                authentication.getName(), userId, request.getActive());
        userDetailsService.evictUser(res.getEmail());
        return ResponseEntity.ok(res);
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLogResponse>> getAuditLogs(Authentication authentication) {
        return ResponseEntity.ok(auditLogService.getLogsForCollegeAdmin(authentication.getName()));
    }

    @GetMapping("/reports/export")
    public ResponseEntity<String> exportOrdersCsv(Authentication authentication) {
        String csv = adminManagementService.exportCollegeOrdersCsv(authentication.getName());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"campusq-college-orders.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }

    private void recordAdminAudit(String email, String action, String targetType, Long targetId, String details) {
        Long collegeId = userRepository.findByEmail(email)
                .map(AppUser::getCollege)
                .map(c -> c.getId())
                .orElse(null);
        auditLogService.record(email, "ADMIN", collegeId, action, targetType, targetId, details);
    }
}
