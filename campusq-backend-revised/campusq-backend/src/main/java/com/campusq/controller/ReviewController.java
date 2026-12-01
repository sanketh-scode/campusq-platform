package com.campusq.controller;

import com.campusq.dto.request.ReviewCreateRequest;
import com.campusq.dto.response.ReviewResponse;
import com.campusq.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<ReviewResponse> submitReview(
            @Valid @RequestBody ReviewCreateRequest request,
            Authentication authentication) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(reviewService.submitReview(authentication.getName(), request));
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<List<ReviewResponse>> getVendorReviews(
            @PathVariable Long vendorId,
            Authentication authentication) {
        return ResponseEntity.ok(reviewService.getVendorReviews(vendorId, authentication.getName()));
    }

    @GetMapping("/my")
    public ResponseEntity<List<Long>> getMyReviewedOrderIds(Authentication authentication) {
        return ResponseEntity.ok(reviewService.getMyReviewedOrderIds(authentication.getName()));
    }
}
