package com.campusq.service;

import com.campusq.dto.response.AdminOverviewResponse;
import com.campusq.dto.response.SuperAdminAnalyticsResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.College;
import com.campusq.enums.OrderStatus;
import com.campusq.enums.Role;
import com.campusq.enums.VendorStatus;
import com.campusq.repository.CollegeRepository;
import com.campusq.repository.ComplaintRepository;
import com.campusq.repository.CustomerOrderRepository;
import com.campusq.repository.UserRepository;
import com.campusq.repository.VendorRepository;
import com.campusq.repository.VendorReviewRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminManagementServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private VendorRepository vendorRepository;
    @Mock
    private CustomerOrderRepository orderRepository;
    @Mock
    private ComplaintRepository complaintRepository;
    @Mock
    private CollegeRepository collegeRepository;
    @Mock
    private VendorReviewRepository reviewRepository;
    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private AdminManagementService adminManagementService;

    @Test
    void getSuperAdminAnalytics_shouldAggregateCollegesUsingProjectionQueries() throws Exception {
        College mvit = new College();
        setId(mvit, 1L);
        mvit.setCollegeName("MVIT");
        mvit.setCollegeCode("MVIT");
        mvit.setActive(true);

        when(collegeRepository.findAllByOrderByCollegeNameAsc()).thenReturn(List.of(mvit));
        when(userRepository.countByRoleIn(List.of(Role.ADMIN))).thenReturn(1L);
        when(userRepository.countByRoleIn(List.of(Role.STUDENT, Role.STAFF))).thenReturn(25L);
        when(vendorRepository.countVendorsByCollege())
                .thenReturn(Collections.singletonList(new Object[]{1L, 3L}));
        when(userRepository.countUsersByCollegeAndRoles(List.of(Role.STUDENT, Role.STAFF)))
                .thenReturn(Collections.singletonList(new Object[]{1L, 25L}));
        when(orderRepository.findPlatformOrderMetricsByCollege())
                .thenReturn(Collections.singletonList(new Object[]{1L, 10L, new BigDecimal("450.00")}));

        SuperAdminAnalyticsResponse res = adminManagementService.getSuperAdminAnalytics();

        assertEquals(1L, res.getTotalColleges());
        assertEquals(3L, res.getTotalVendors());
        assertEquals(25L, res.getTotalStudentsAndStaff());
        assertEquals(10L, res.getTotalOrders());
        assertEquals(new BigDecimal("450.00"), res.getTotalRevenue());
        assertEquals(1, res.getCollegeStats().size());
        assertEquals("MVIT", res.getCollegeStats().get(0).getCollegeCode());
    }

    @Test
    void getCollegeOverview_shouldAggregateCollegeVendorPerformance() throws Exception {
        College mvit = new College();
        setId(mvit, 1L);
        mvit.setCollegeCode("MVIT");

        AppUser admin = new AppUser();
        setId(admin, 2L);
        admin.setEmail("admin@mvit.edu");
        admin.setRole(Role.ADMIN);
        admin.setCollege(mvit);

        when(userRepository.findByEmail("admin@mvit.edu")).thenReturn(Optional.of(admin));
        when(vendorRepository.findVendorMetricsByCollegeId(1L))
                .thenReturn(Collections.singletonList(new Object[]{10L, "Central Canteen", VendorStatus.APPROVED, true}));
        when(orderRepository.findOrderMetricsByCollegeId(1L))
                .thenReturn(Collections.singletonList(new Object[]{10L, OrderStatus.COMPLETED, new BigDecimal("95.00")}));
        when(complaintRepository.findByCollegeIdOrderByCreatedAtDesc(1L)).thenReturn(List.of());
        when(userRepository.countByCollegeIdAndRoleIn(1L, List.of(Role.STUDENT, Role.STAFF))).thenReturn(12L);
        when(reviewRepository.findRatingStatsByVendorIds(List.of(10L)))
                .thenReturn(Collections.singletonList(new Object[]{10L, 4.8d, 4L}));

        AdminOverviewResponse res = adminManagementService.getCollegeOverview("admin@mvit.edu");

        assertEquals(1L, res.getTotalVendors());
        assertEquals(1L, res.getApprovedVendors());
        assertEquals(12L, res.getTotalStudentsAndStaff());
        assertEquals(new BigDecimal("95.00"), res.getTotalRevenue());
        assertEquals(1, res.getVendorPerformance().size());
        assertEquals(4.8, res.getVendorPerformance().get(0).getAverageRating());
    }

    private static void setId(Object entity, Long id) throws Exception {
        Field idField = entity.getClass().getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(entity, id);
    }
}
