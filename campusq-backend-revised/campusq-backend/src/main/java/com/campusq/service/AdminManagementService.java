package com.campusq.service;

import com.campusq.dto.response.AdminOverviewResponse;
import com.campusq.dto.response.AdminUserSummaryResponse;
import com.campusq.dto.response.SuperAdminAnalyticsResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.College;
import com.campusq.entity.Complaint;
import com.campusq.entity.CustomerOrder;
import com.campusq.enums.ComplaintStatus;
import com.campusq.enums.OrderStatus;
import com.campusq.enums.Role;
import com.campusq.enums.VendorStatus;
import com.campusq.exception.BadRequestException;
import com.campusq.exception.ForbiddenException;
import com.campusq.exception.ResourceNotFoundException;
import com.campusq.repository.CollegeRepository;
import com.campusq.repository.ComplaintRepository;
import com.campusq.repository.CustomerOrderRepository;
import com.campusq.repository.UserRepository;
import com.campusq.repository.VendorRepository;
import com.campusq.repository.VendorReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminManagementService {

    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final CustomerOrderRepository orderRepository;
    private final ComplaintRepository complaintRepository;
    private final CollegeRepository collegeRepository;
    private final VendorReviewRepository reviewRepository;
    private final AuditLogService auditLogService;

    public AdminManagementService(
            UserRepository userRepository,
            VendorRepository vendorRepository,
            CustomerOrderRepository orderRepository,
            ComplaintRepository complaintRepository,
            CollegeRepository collegeRepository,
            VendorReviewRepository reviewRepository,
            AuditLogService auditLogService) {

        this.userRepository = userRepository;
        this.vendorRepository = vendorRepository;
        this.orderRepository = orderRepository;
        this.complaintRepository = complaintRepository;
        this.collegeRepository = collegeRepository;
        this.reviewRepository = reviewRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse getCollegeOverview(String adminEmail) {
        AppUser admin = getCollegeAdmin(adminEmail);
        Long collegeId = admin.getCollege().getId();

        // Projection rows: [0]=vendorId, [1]=shopName, [2]=approvalStatus, [3]=available
        List<Object[]> vendorRows = vendorRepository.findVendorMetricsByCollegeId(collegeId);
        // Projection rows: [0]=vendorId, [1]=status, [2]=totalAmount
        List<Object[]> orderRows = orderRepository.findOrderMetricsByCollegeId(collegeId);
        List<Complaint> complaints = complaintRepository.findByCollegeIdOrderByCreatedAtDesc(collegeId);
        long studentsAndStaffCount = userRepository.countByCollegeIdAndRoleIn(collegeId, List.of(Role.STUDENT, Role.STAFF));

        long pendingVendors = 0;
        long approvedVendors = 0;
        List<Long> vendorIds = new ArrayList<>();
        for (Object[] vr : vendorRows) {
            vendorIds.add(((Number) vr[0]).longValue());
            VendorStatus vs = (VendorStatus) vr[2];
            if (vs == VendorStatus.PENDING) pendingVendors++;
            else if (vs == VendorStatus.APPROVED) approvedVendors++;
        }

        long openComplaints = complaints.stream().filter(c -> c.getStatus() == ComplaintStatus.OPEN).count();

        long activeOrders = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        Map<Long, long[]> vendorCounts = new HashMap<>();
        Map<Long, BigDecimal> vendorRevenue = new HashMap<>();

        for (Object[] orow : orderRows) {
            Long vid = ((Number) orow[0]).longValue();
            OrderStatus status = (OrderStatus) orow[1];
            BigDecimal amount = toBigDecimal(orow[2]);

            long[] counts = vendorCounts.computeIfAbsent(vid, k -> new long[2]);
            counts[0]++;
            if (status == OrderStatus.COMPLETED) {
                counts[1]++;
            }
            if (status != OrderStatus.COMPLETED && status != OrderStatus.CANCELLED) {
                activeOrders++;
            }
            if (status != OrderStatus.CANCELLED) {
                totalRevenue = totalRevenue.add(amount);
                vendorRevenue.merge(vid, amount, BigDecimal::add);
            }
        }

        Map<Long, double[]> ratingMap = new HashMap<>();
        if (!vendorIds.isEmpty()) {
            for (Object[] row : reviewRepository.findRatingStatsByVendorIds(vendorIds)) {
                Long vid = ((Number) row[0]).longValue();
                double avg = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
                long cnt = row[2] != null ? ((Number) row[2]).longValue() : 0L;
                ratingMap.put(vid, new double[]{avg, cnt});
            }
        }

        List<AdminOverviewResponse.VendorPerformanceMetric> performance = new ArrayList<>();
        for (Object[] vr : vendorRows) {
            Long vid = ((Number) vr[0]).longValue();
            String shopName = (String) vr[1];
            VendorStatus vs = (VendorStatus) vr[2];
            boolean avail = Boolean.TRUE.equals(vr[3]);

            AdminOverviewResponse.VendorPerformanceMetric m = new AdminOverviewResponse.VendorPerformanceMetric();
            m.setVendorId(vid);
            m.setShopName(shopName);
            m.setApprovalStatus(vs != null ? vs.name() : "PENDING");
            m.setAvailable(avail);
            long[] counts = vendorCounts.getOrDefault(vid, new long[]{0L, 0L});
            m.setTotalOrders(counts[0]);
            m.setCompletedOrders(counts[1]);
            m.setRevenue(vendorRevenue.getOrDefault(vid, BigDecimal.ZERO));
            double[] rStats = ratingMap.getOrDefault(vid, new double[]{0.0, 0});
            m.setAverageRating(Math.round(rStats[0] * 10.0) / 10.0);
            m.setReviewCount((long) rStats[1]);
            performance.add(m);
        }
        performance.sort(Comparator.comparing(AdminOverviewResponse.VendorPerformanceMetric::getRevenue).reversed());

        AdminOverviewResponse response = new AdminOverviewResponse();
        response.setTotalVendors(vendorRows.size());
        response.setPendingVendors(pendingVendors);
        response.setApprovedVendors(approvedVendors);
        response.setTotalStudentsAndStaff(studentsAndStaffCount);
        response.setTotalOrders(orderRows.size());
        response.setActiveOrders(activeOrders);
        response.setOpenComplaints(openComplaints);
        response.setTotalRevenue(totalRevenue);
        response.setVendorPerformance(performance);
        return response;
    }

    @Transactional(readOnly = true)
    public List<AdminUserSummaryResponse> getCollegeUsers(String adminEmail) {
        AppUser admin = getCollegeAdmin(adminEmail);
        Long collegeId = admin.getCollege().getId();

        List<AppUser> users = userRepository.findByCollegeIdAndRoleInOrderByCreatedAtDesc(
                collegeId,
                List.of(Role.STUDENT, Role.STAFF)
        );
        Map<Long, Long> orderCountByStudent = new HashMap<>();
        for (Object[] row : orderRepository.countOrdersByStudentInCollege(collegeId)) {
            orderCountByStudent.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }

        return users.stream().map(u -> {
            AdminUserSummaryResponse res = new AdminUserSummaryResponse();
            res.setId(u.getId());
            res.setFullName(u.getFullName());
            res.setEmail(u.getEmail());
            res.setRole(u.getRole().name());
            res.setStaffVerified(u.isStaffVerified());
            res.setActive(u.isActive());
            res.setCollegeCode(u.getCollege() != null ? u.getCollege().getCollegeCode() : null);
            res.setCreatedAt(u.getCreatedAt());
            res.setOrderCount(orderCountByStudent.getOrDefault(u.getId(), 0L));
            return res;
        }).toList();
    }

    @Transactional
    public AdminUserSummaryResponse updateCollegeUserStatus(String adminEmail, Long userId, boolean active) {
        AppUser admin = getCollegeAdmin(adminEmail);
        AppUser target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (target.getRole() != Role.STUDENT && target.getRole() != Role.STAFF) {
            throw new BadRequestException("Only Student or Staff accounts can be managed here");
        }
        if (target.getCollege() == null || !target.getCollege().getId().equals(admin.getCollege().getId())) {
            throw new ForbiddenException("You cannot manage users from another college");
        }

        target.setActive(active);
        AppUser saved = userRepository.save(target);

        auditLogService.record(
                admin.getEmail(),
                admin.getRole().name(),
                admin.getCollege().getId(),
                active ? "USER_ENABLED" : "USER_DISABLED",
                "USER",
                saved.getId(),
                (active ? "Enabled " : "Disabled ") + saved.getRole().name() + " account " + saved.getEmail()
        );

        AdminUserSummaryResponse res = new AdminUserSummaryResponse();
        res.setId(saved.getId());
        res.setFullName(saved.getFullName());
        res.setEmail(saved.getEmail());
        res.setRole(saved.getRole().name());
        res.setStaffVerified(saved.isStaffVerified());
        res.setActive(saved.isActive());
        res.setCollegeCode(saved.getCollege().getCollegeCode());
        res.setCreatedAt(saved.getCreatedAt());
        res.setOrderCount(orderRepository.findByStudentId(saved.getId()).size());
        return res;
    }

    @Transactional(readOnly = true)
    public String exportCollegeOrdersCsv(String adminEmail) {
        AppUser admin = getCollegeAdmin(adminEmail);
        List<CustomerOrder> orders = orderRepository.findByVendorUserCollegeIdOrderByCreatedAtDesc(
                admin.getCollege().getId()
        );

        StringBuilder sb = new StringBuilder();
        sb.append("OrderId,TokenNumber,TokenDate,StudentName,StudentEmail,VendorShop,Status,PaymentMethod,PaymentStatus,TotalAmount,CreatedAt\n");
        for (CustomerOrder o : orders) {
            sb.append(o.getId()).append(',')
              .append(o.getTokenNumber()).append(',')
              .append(csvEscape(String.valueOf(o.getTokenDate()))).append(',')
              .append(csvEscape(o.getStudent().getFullName())).append(',')
              .append(csvEscape(o.getStudent().getEmail())).append(',')
              .append(csvEscape(o.getVendor().getShopName())).append(',')
              .append(csvEscape(o.getStatus().name())).append(',')
              .append(csvEscape(o.getPaymentMethod() != null ? o.getPaymentMethod().name() : "N/A")).append(',')
              .append(csvEscape(o.getPaymentStatus().name())).append(',')
              .append(o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO).append(',')
              .append(csvEscape(o.getCreatedAt() != null ? o.getCreatedAt().toString() : ""))
              .append('\n');
        }
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public SuperAdminAnalyticsResponse getSuperAdminAnalytics() {
        List<College> colleges = collegeRepository.findAllByOrderByCollegeNameAsc();

        long adminCount = userRepository.countByRoleIn(List.of(Role.ADMIN));
        long studentStaffCount = userRepository.countByRoleIn(List.of(Role.STUDENT, Role.STAFF));

        Map<Long, Long> vendorsByCollege = new HashMap<>();
        long totalVendors = 0;
        for (Object[] row : vendorRepository.countVendorsByCollege()) {
            Long cid = ((Number) row[0]).longValue();
            long cnt = ((Number) row[1]).longValue();
            vendorsByCollege.put(cid, cnt);
            totalVendors += cnt;
        }

        Map<Long, Long> usersByCollege = new HashMap<>();
        for (Object[] row : userRepository.countUsersByCollegeAndRoles(List.of(Role.STUDENT, Role.STAFF))) {
            usersByCollege.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }

        Map<Long, Long> ordersByCollege = new HashMap<>();
        Map<Long, BigDecimal> revenueByCollege = new HashMap<>();
        long totalOrders = 0;
        BigDecimal platformRevenue = BigDecimal.ZERO;

        for (Object[] row : orderRepository.findPlatformOrderMetricsByCollege()) {
            Long cid = ((Number) row[0]).longValue();
            long cnt = ((Number) row[1]).longValue();
            BigDecimal rev = toBigDecimal(row[2]);
            ordersByCollege.put(cid, cnt);
            revenueByCollege.put(cid, rev);
            totalOrders += cnt;
            platformRevenue = platformRevenue.add(rev);
        }

        List<SuperAdminAnalyticsResponse.CollegeMetric> collegeStats = new ArrayList<>();
        for (College c : colleges) {
            SuperAdminAnalyticsResponse.CollegeMetric m = new SuperAdminAnalyticsResponse.CollegeMetric();
            m.setCollegeId(c.getId());
            m.setCollegeName(c.getCollegeName());
            m.setCollegeCode(c.getCollegeCode());
            m.setActive(c.isActive());
            m.setVendorsCount(vendorsByCollege.getOrDefault(c.getId(), 0L));
            m.setUsersCount(usersByCollege.getOrDefault(c.getId(), 0L));
            m.setOrdersCount(ordersByCollege.getOrDefault(c.getId(), 0L));
            m.setRevenue(revenueByCollege.getOrDefault(c.getId(), BigDecimal.ZERO));
            collegeStats.add(m);
        }

        SuperAdminAnalyticsResponse response = new SuperAdminAnalyticsResponse();
        response.setTotalColleges(colleges.size());
        response.setActiveColleges(colleges.stream().filter(College::isActive).count());
        response.setTotalCollegeAdmins(adminCount);
        response.setTotalVendors(totalVendors);
        response.setTotalStudentsAndStaff(studentStaffCount);
        response.setTotalOrders(totalOrders);
        response.setTotalRevenue(platformRevenue);
        response.setCollegeStats(collegeStats);
        return response;
    }

    private AppUser getCollegeAdmin(String adminEmail) {
        AppUser admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Admin account not found"));

        if (admin.getRole() != Role.ADMIN) {
            throw new ForbiddenException("Only college admins can access this resource");
        }
        if (admin.getCollege() == null) {
            throw new BadRequestException("Admin is not assigned to a college");
        }
        return admin;
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return new BigDecimal(val.toString());
    }

    private String csvEscape(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }
}
