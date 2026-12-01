package com.campusq.service;

import com.campusq.dto.response.VendorAnalyticsResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.Vendor;
import com.campusq.enums.OrderStatus;
import com.campusq.enums.PaymentMethod;
import com.campusq.enums.Role;
import com.campusq.enums.VendorStatus;
import com.campusq.repository.CustomerOrderRepository;
import com.campusq.repository.ProductRepository;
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
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VendorAnalyticsServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private VendorRepository vendorRepository;
    @Mock
    private CustomerOrderRepository orderRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private VendorReviewRepository reviewRepository;

    @InjectMocks
    private VendorAnalyticsService analyticsService;

    @Test
    void getVendorAnalytics_shouldComputeMetricsWithoutClassCastOrLoadingBlobs() throws Exception {
        AppUser vendorUser = new AppUser();
        setId(vendorUser, 1L);
        vendorUser.setEmail("vendor@mvit.edu");
        vendorUser.setRole(Role.VENDOR);

        Vendor vendor = new Vendor();
        setId(vendor, 10L);
        vendor.setUser(vendorUser);
        vendor.setApprovalStatus(VendorStatus.APPROVED);

        LocalDate today = LocalDate.now();
        Object[] order1 = new Object[]{101L, today, OrderStatus.COMPLETED, PaymentMethod.ONLINE_UPI, new BigDecimal("120.00")};
        Object[] order2 = new Object[]{102L, today, OrderStatus.CANCELLED, PaymentMethod.COD, new BigDecimal("50.00")};

        when(userRepository.findByEmail("vendor@mvit.edu")).thenReturn(Optional.of(vendorUser));
        when(vendorRepository.findByUserId(1L)).thenReturn(Optional.of(vendor));
        when(orderRepository.findOrderMetricsByVendorEmail("vendor@mvit.edu"))
                .thenReturn(List.of(order1, order2));
        when(orderRepository.findTopProductMetricsByVendorEmail("vendor@mvit.edu"))
                .thenReturn(Collections.singletonList(new Object[]{5L, "Masala Dosa", 3L, new BigDecimal("120.00")}));
        when(productRepository.findByVendorIdAndDeletedFalse(10L)).thenReturn(List.of());
        when(reviewRepository.findRatingStatsByVendorId(10L))
                .thenReturn(Collections.singletonList(new Object[]{4.5d, 2L}));

        VendorAnalyticsResponse res = analyticsService.getVendorAnalytics("vendor@mvit.edu", "7d");

        assertEquals(2L, res.getTotalOrders());
        assertEquals(1L, res.getCompletedOrders());
        assertEquals(1L, res.getCancelledOrders());
        assertEquals(new BigDecimal("120.00"), res.getTotalRevenue());
        assertEquals(4.5, res.getAverageRating());
        assertEquals(2L, res.getReviewCount());
        assertEquals(1, res.getTopProducts().size());
        assertEquals("Masala Dosa", res.getTopProducts().get(0).getProductName());
    }

    private static void setId(Object entity, Long id) throws Exception {
        Field idField = entity.getClass().getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(entity, id);
    }
}
