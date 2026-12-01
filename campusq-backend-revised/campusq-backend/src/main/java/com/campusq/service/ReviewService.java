package com.campusq.service;

import com.campusq.dto.request.ReviewCreateRequest;
import com.campusq.dto.request.ReviewReplyRequest;
import com.campusq.dto.response.OrderResponse;
import com.campusq.dto.response.ReviewResponse;
import com.campusq.dto.response.VendorApprovalResponse;
import com.campusq.dto.response.VendorSummaryResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.CustomerOrder;
import com.campusq.entity.Vendor;
import com.campusq.entity.VendorReview;
import com.campusq.enums.OrderStatus;
import com.campusq.enums.Role;
import com.campusq.exception.BadRequestException;
import com.campusq.exception.ConflictException;
import com.campusq.exception.ForbiddenException;
import com.campusq.exception.ResourceNotFoundException;
import com.campusq.repository.CustomerOrderRepository;
import com.campusq.repository.UserRepository;
import com.campusq.repository.VendorRepository;
import com.campusq.repository.VendorReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ReviewService {

    private static final List<OrderStatus> ACTIVE_QUEUE_STATUSES = List.of(
            OrderStatus.PENDING,
            OrderStatus.AWAITING_PAYMENT,
            OrderStatus.PREPARING
    );

    private final VendorReviewRepository reviewRepository;
    private final CustomerOrderRepository orderRepository;
    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final NotificationService notificationService;

    public ReviewService(
            VendorReviewRepository reviewRepository,
            CustomerOrderRepository orderRepository,
            UserRepository userRepository,
            VendorRepository vendorRepository,
            NotificationService notificationService) {

        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.vendorRepository = vendorRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public ReviewResponse submitReview(String studentEmail, ReviewCreateRequest request) {
        AppUser student = userRepository.findByEmail(studentEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));

        if (student.getRole() != Role.STUDENT && student.getRole() != Role.STAFF) {
            throw new ForbiddenException("Only students or staff can submit reviews");
        }

        CustomerOrder order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));

        if (!order.getStudent().getId().equals(student.getId())) {
            throw new ForbiddenException("You can only review your own orders");
        }

        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new BadRequestException("Only completed orders can be reviewed");
        }

        if (reviewRepository.existsByOrderId(order.getId())) {
            throw new ConflictException("You have already reviewed this order");
        }

        VendorReview review = new VendorReview();
        review.setStudent(student);
        review.setVendor(order.getVendor());
        review.setOrder(order);
        review.setRating(request.getRating());
        review.setComment(
                request.getComment() != null && !request.getComment().isBlank()
                        ? request.getComment().trim()
                        : null
        );

        VendorReview saved = reviewRepository.save(review);

        notificationService.notifyUser(
                order.getVendor().getUser(),
                "New " + saved.getRating() + "★ Review Received",
                student.getFullName() + " rated Order #" + order.getId() + " " + saved.getRating() + "/5.",
                order.getId()
        );

        return mapResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getVendorReviews(Long vendorId, String requesterEmail) {
        AppUser requester = userRepository.findByEmail(requesterEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));

        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor not found"));

        if (requester.getRole() != Role.SUPER_ADMIN) {
            if (requester.getCollege() == null || vendor.getUser().getCollege() == null
                    || !requester.getCollege().getId().equals(vendor.getUser().getCollege().getId())) {
                throw new ForbiddenException("You cannot view reviews for another college's vendor");
            }
        }

        return reviewRepository.findByVendorIdOrderByCreatedAtDesc(vendorId)
                .stream()
                .map(this::mapResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Long> getMyReviewedOrderIds(String studentEmail) {
        return reviewRepository.findReviewedOrderIdsByStudentEmail(studentEmail);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getMyVendorReviews(String vendorEmail) {
        Vendor vendor = getVendorByEmail(vendorEmail);
        return reviewRepository.findByVendorIdOrderByCreatedAtDesc(vendor.getId())
                .stream()
                .map(this::mapResponse)
                .toList();
    }

    @Transactional
    public ReviewResponse replyToReview(Long reviewId, String vendorEmail, ReviewReplyRequest request) {
        Vendor vendor = getVendorByEmail(vendorEmail);

        VendorReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));

        if (!review.getVendor().getId().equals(vendor.getId())) {
            throw new ForbiddenException("You can only reply to reviews for your own shop");
        }

        review.setVendorReply(request.getReply().trim());
        review.setRepliedAt(LocalDateTime.now());
        VendorReview saved = reviewRepository.save(review);

        notificationService.notifyUser(
                review.getStudent(),
                "Vendor Replied to Your Review",
                vendor.getShopName() + " replied: " + saved.getVendorReply(),
                review.getOrder().getId()
        );

        return mapResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<VendorSummaryResponse> enrichVendorSummaries(List<VendorSummaryResponse> vendors) {
        if (vendors == null || vendors.isEmpty()) {
            return vendors;
        }
        List<Long> ids = vendors.stream().map(VendorSummaryResponse::getVendorId).toList();

        Map<Long, double[]> ratingMap = buildRatingMap(ids);
        Map<Long, Long> activeMap = buildActiveQueueMap(ids);

        for (VendorSummaryResponse v : vendors) {
            double[] ratingStats = ratingMap.getOrDefault(v.getVendorId(), new double[]{0.0, 0});
            v.setAverageRating(Math.round(ratingStats[0] * 10.0) / 10.0);
            v.setReviewCount((long) ratingStats[1]);

            long activeCount = activeMap.getOrDefault(v.getVendorId(), 0L);
            v.setActiveOrderCount(activeCount);
            v.setEstimatedWaitMinutes((int) Math.min(60, 8 + activeCount * 4));
        }
        return vendors;
    }

    @Transactional(readOnly = true)
    public List<VendorApprovalResponse> enrichVendorApprovals(List<VendorApprovalResponse> vendors) {
        if (vendors == null || vendors.isEmpty()) {
            return vendors;
        }
        List<Long> ids = vendors.stream().map(VendorApprovalResponse::getVendorId).toList();
        Map<Long, double[]> ratingMap = buildRatingMap(ids);
        for (VendorApprovalResponse v : vendors) {
            double[] ratingStats = ratingMap.getOrDefault(v.getVendorId(), new double[]{0.0, 0});
            v.setAverageRating(Math.round(ratingStats[0] * 10.0) / 10.0);
            v.setReviewCount((long) ratingStats[1]);
        }
        return vendors;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> enrichOrdersReviewedFlag(String studentEmail, List<OrderResponse> orders) {
        if (orders == null || orders.isEmpty()) {
            return orders;
        }
        Set<Long> reviewedOrderIds = new HashSet<>(reviewRepository.findReviewedOrderIdsByStudentEmail(studentEmail));
        for (OrderResponse o : orders) {
            o.setReviewed(reviewedOrderIds.contains(o.getOrderId()));
        }
        return orders;
    }

    private Map<Long, double[]> buildRatingMap(List<Long> vendorIds) {
        Map<Long, double[]> map = new HashMap<>();
        for (Object[] row : reviewRepository.findRatingStatsByVendorIds(vendorIds)) {
            Long vid = ((Number) row[0]).longValue();
            Double avg = row[1] != null ? ((Number) row[1]).doubleValue() : 0.0;
            Long cnt = row[2] != null ? ((Number) row[2]).longValue() : 0L;
            map.put(vid, new double[]{avg, cnt});
        }
        return map;
    }

    private Map<Long, Long> buildActiveQueueMap(List<Long> vendorIds) {
        Map<Long, Long> map = new HashMap<>();
        for (Object[] row : orderRepository.countActiveOrdersByVendorIds(vendorIds, ACTIVE_QUEUE_STATUSES)) {
            Long vid = ((Number) row[0]).longValue();
            Long cnt = row[1] != null ? ((Number) row[1]).longValue() : 0L;
            map.put(vid, cnt);
        }
        return map;
    }

    private Vendor getVendorByEmail(String vendorEmail) {
        AppUser user = userRepository.findByEmail(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor account not found"));

        if (user.getRole() != Role.VENDOR) {
            throw new ForbiddenException("Only vendors can access shop reviews");
        }

        return vendorRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Vendor profile not found"));
    }

    private ReviewResponse mapResponse(VendorReview r) {
        ReviewResponse response = new ReviewResponse();
        response.setId(r.getId());
        response.setOrderId(r.getOrder().getId());
        response.setVendorId(r.getVendor().getId());
        response.setVendorName(r.getVendor().getShopName());
        response.setStudentName(r.getStudent().getFullName());
        response.setRating(r.getRating());
        response.setComment(r.getComment());
        response.setVendorReply(r.getVendorReply());
        response.setRepliedAt(r.getRepliedAt());
        response.setCreatedAt(r.getCreatedAt());
        return response;
    }
}
