package com.campusq.service;

import com.campusq.dto.request.ReviewCreateRequest;
import com.campusq.dto.response.ReviewResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.CustomerOrder;
import com.campusq.entity.Vendor;
import com.campusq.entity.VendorReview;
import com.campusq.enums.OrderStatus;
import com.campusq.enums.Role;
import com.campusq.exception.BadRequestException;
import com.campusq.exception.ConflictException;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private VendorReviewRepository reviewRepository;
    @Mock
    private CustomerOrderRepository orderRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private VendorRepository vendorRepository;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private ReviewService reviewService;

    @Test
    void submitReview_shouldSucceedForCompletedOrder() throws Exception {
        AppUser student = new AppUser();
        setId(student, 1L);
        student.setFullName("Aarav");
        student.setEmail("aarav@mvit.edu");
        student.setRole(Role.STUDENT);

        AppUser vendorUser = new AppUser();
        setId(vendorUser, 2L);

        Vendor vendor = new Vendor();
        setId(vendor, 10L);
        vendor.setUser(vendorUser);
        vendor.setShopName("Central Canteen");

        CustomerOrder order = new CustomerOrder();
        setId(order, 100L);
        order.setStudent(student);
        order.setVendor(vendor);
        order.setStatus(OrderStatus.COMPLETED);

        ReviewCreateRequest req = new ReviewCreateRequest();
        req.setOrderId(100L);
        req.setRating(5);
        req.setComment("Fast pickup!");

        when(userRepository.findByEmail("aarav@mvit.edu")).thenReturn(Optional.of(student));
        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));
        when(reviewRepository.existsByOrderId(100L)).thenReturn(false);
        when(reviewRepository.save(any(VendorReview.class))).thenAnswer(inv -> {
            VendorReview r = inv.getArgument(0);
            setId(r, 50L);
            return r;
        });

        ReviewResponse res = reviewService.submitReview("aarav@mvit.edu", req);
        assertEquals(5, res.getRating());
        assertEquals("Central Canteen", res.getVendorName());
    }

    @Test
    void submitReview_shouldRejectNonCompletedOrDuplicateOrder() throws Exception {
        AppUser student = new AppUser();
        setId(student, 1L);
        student.setEmail("aarav@mvit.edu");
        student.setRole(Role.STUDENT);

        CustomerOrder order = new CustomerOrder();
        setId(order, 100L);
        order.setStudent(student);
        order.setStatus(OrderStatus.PREPARING);

        ReviewCreateRequest req = new ReviewCreateRequest();
        req.setOrderId(100L);
        req.setRating(4);

        when(userRepository.findByEmail("aarav@mvit.edu")).thenReturn(Optional.of(student));
        when(orderRepository.findById(100L)).thenReturn(Optional.of(order));

        assertThrows(BadRequestException.class, () -> reviewService.submitReview("aarav@mvit.edu", req));

        order.setStatus(OrderStatus.COMPLETED);
        when(reviewRepository.existsByOrderId(100L)).thenReturn(true);
        assertThrows(ConflictException.class, () -> reviewService.submitReview("aarav@mvit.edu", req));
    }

    private static void setId(Object entity, Long id) throws Exception {
        Field idField = entity.getClass().getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(entity, id);
    }
}
