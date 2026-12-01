package com.campusq.controller;

import com.campusq.dto.request.ReviewReplyRequest;
import com.campusq.dto.response.ReviewResponse;
import com.campusq.dto.response.VendorAnalyticsResponse;
import com.campusq.service.ReviewService;
import com.campusq.service.VendorAnalyticsService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/vendor")
public class VendorInsightsController {

    private final VendorAnalyticsService analyticsService;
    private final ReviewService reviewService;

    public VendorInsightsController(
            VendorAnalyticsService analyticsService,
            ReviewService reviewService) {
        this.analyticsService = analyticsService;
        this.reviewService = reviewService;
    }

    @GetMapping("/analytics")
    public ResponseEntity<VendorAnalyticsResponse> getAnalytics(
            @RequestParam(defaultValue = "7d") String range,
            Authentication authentication) {
        return ResponseEntity.ok(
                analyticsService.getVendorAnalytics(authentication.getName(), range)
        );
    }

    @GetMapping("/reviews")
    public ResponseEntity<List<ReviewResponse>> getMyReviews(Authentication authentication) {
        return ResponseEntity.ok(reviewService.getMyVendorReviews(authentication.getName()));
    }

    @PutMapping("/reviews/{reviewId}/reply")
    public ResponseEntity<ReviewResponse> replyToReview(
            @PathVariable Long reviewId,
            @Valid @RequestBody ReviewReplyRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                reviewService.replyToReview(reviewId, authentication.getName(), request)
        );
    }
}
