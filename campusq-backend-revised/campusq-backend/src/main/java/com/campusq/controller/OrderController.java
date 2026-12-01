package com.campusq.controller;

import com.campusq.dto.request.OrderPaymentRequest;
import com.campusq.dto.request.OrderRequest;
import com.campusq.dto.request.OrderStatusUpdateRequest;
import com.campusq.dto.request.PickupVerifyRequest;
import com.campusq.dto.request.StaffVerificationRequest;
import com.campusq.dto.response.OrderResponse;
import com.campusq.service.OrderService;
import com.campusq.service.ReviewService;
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
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final ReviewService reviewService;

    public OrderController(OrderService orderService, ReviewService reviewService) {
        this.orderService = orderService;
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @Valid @RequestBody OrderRequest request,
            Authentication authentication) {

        OrderResponse response = orderService.placeOrder(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/my-orders")
    public ResponseEntity<List<OrderResponse>> getMyOrders(Authentication authentication) {
        return ResponseEntity.ok(
                reviewService.enrichOrdersReviewedFlag(
                        authentication.getName(),
                        orderService.getMyOrders(authentication.getName())
                )
        );
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponse> getMyOrderById(
            @PathVariable Long orderId,
            Authentication authentication) {
        return ResponseEntity.ok(
                orderService.getMyOrderById(orderId, authentication.getName())
        );
    }

    @PutMapping("/{orderId}/pay")
    public ResponseEntity<OrderResponse> submitPayment(
            @PathVariable Long orderId,
            @Valid @RequestBody OrderPaymentRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                orderService.submitPayment(orderId, authentication.getName(), request)
        );
    }

    @PutMapping("/{orderId}/complete")
    public ResponseEntity<OrderResponse> completeOrderByStudent(
            @PathVariable Long orderId,
            Authentication authentication) {
        return ResponseEntity.ok(
                orderService.completeOrderByStudent(orderId, authentication.getName())
        );
    }

    @PutMapping("/{orderId}/cancel")
    public ResponseEntity<OrderResponse> cancelOrder(
            @PathVariable Long orderId,
            Authentication authentication) {
        return ResponseEntity.ok(
                orderService.cancelOrder(orderId, authentication.getName())
        );
    }

    @GetMapping("/vendor/orders")
    public ResponseEntity<List<OrderResponse>> getVendorOrders(Authentication authentication) {
        return ResponseEntity.ok(orderService.getVendorOrders(authentication.getName()));
    }

    @PutMapping("/{orderId}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody OrderStatusUpdateRequest request,
            Authentication authentication) {

        OrderResponse response = orderService.updateOrderStatus(
                orderId,
                authentication.getName(),
                request.getStatus(),
                request.getEstimatedPrepMinutes()
        );
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{orderId}/confirm-payment")
    public ResponseEntity<OrderResponse> confirmPaymentByVendor(
            @PathVariable Long orderId,
            Authentication authentication) {
        return ResponseEntity.ok(
                orderService.confirmPaymentByVendor(orderId, authentication.getName())
        );
    }

    @DeleteMapping("/my-orders/history")
    public ResponseEntity<Map<String, Object>> clearMyOrderHistory(Authentication authentication) {
        int clearedCount = orderService.clearMyOrderHistory(authentication.getName());
        return ResponseEntity.ok(Map.of(
                "clearedCount", clearedCount,
                "message", "Cleared " + clearedCount + " completed/cancelled order(s) from your history."
        ));
    }

    @DeleteMapping("/vendor/history")
    public ResponseEntity<Map<String, Object>> clearVendorOrderHistory(Authentication authentication) {
        int clearedCount = orderService.clearVendorOrderHistory(authentication.getName());
        return ResponseEntity.ok(Map.of(
                "clearedCount", clearedCount,
                "message", "Cleared " + clearedCount + " completed/cancelled order(s) from your vendor order list."
        ));
    }

    @GetMapping("/{orderId}/xerox-file")
    public ResponseEntity<Map<String, String>> downloadOrderXeroxFile(
            @PathVariable Long orderId,
            Authentication authentication) {
        return ResponseEntity.ok(orderService.getOrderXeroxFile(orderId, authentication.getName()));
    }

    @PutMapping("/vendor/verify-staff/{studentId}")
    public ResponseEntity<Map<String, String>> verifyStaffMember(
            @PathVariable Long studentId,
            @Valid @RequestBody StaffVerificationRequest request,
            Authentication authentication) {

        String message = orderService.verifyStaffMember(
                studentId,
                authentication.getName(),
                request.getIsStaff()
        );
        return ResponseEntity.ok(Map.of("message", message));
    }

    @PostMapping("/vendor/verify-pickup")
    public ResponseEntity<OrderResponse> verifyPickupByVendor(
            @Valid @RequestBody PickupVerifyRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                orderService.verifyPickupByVendor(
                        request.getOrderId(),
                        request.getPickupCode(),
                        authentication.getName()
                )
        );
    }
}
