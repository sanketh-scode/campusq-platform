package com.campusq.service;

import com.campusq.dto.response.ProductResponse;
import com.campusq.dto.response.VendorAnalyticsResponse;
import com.campusq.entity.AppUser;
import com.campusq.entity.Product;
import com.campusq.entity.Vendor;
import com.campusq.enums.OrderStatus;
import com.campusq.enums.PaymentMethod;
import com.campusq.enums.Role;
import com.campusq.enums.VendorStatus;
import com.campusq.exception.ForbiddenException;
import com.campusq.exception.ResourceNotFoundException;
import com.campusq.repository.CustomerOrderRepository;
import com.campusq.repository.ProductRepository;
import com.campusq.repository.UserRepository;
import com.campusq.repository.VendorRepository;
import com.campusq.repository.VendorReviewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;

@Service
public class VendorAnalyticsService {

    private final UserRepository userRepository;
    private final VendorRepository vendorRepository;
    private final CustomerOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final VendorReviewRepository reviewRepository;

    public VendorAnalyticsService(
            UserRepository userRepository,
            VendorRepository vendorRepository,
            CustomerOrderRepository orderRepository,
            ProductRepository productRepository,
            VendorReviewRepository reviewRepository) {

        this.userRepository = userRepository;
        this.vendorRepository = vendorRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.reviewRepository = reviewRepository;
    }

    @Transactional(readOnly = true)
    public VendorAnalyticsResponse getVendorAnalytics(String vendorEmail, String rangeParam) {
        Vendor vendor = getApprovedVendor(vendorEmail);
        String range = rangeParam == null ? "7d" : rangeParam.trim().toLowerCase(Locale.ROOT);

        LocalDate today = LocalDate.now();
        LocalDate startDate = switch (range) {
            case "30d" -> today.minusDays(29);
            case "all" -> null;
            default -> {
                range = "7d";
                yield today.minusDays(6);
            }
        };

        // Projection rows: [0]=id, [1]=tokenDate, [2]=status, [3]=paymentMethod, [4]=totalAmount
        List<Object[]> orderRows = orderRepository.findOrderMetricsByVendorEmail(vendor.getUser().getEmail());
        LocalDate effectiveStart = startDate;
        List<Object[]> scopedRows = orderRows.stream()
                .filter(r -> {
                    LocalDate td = (LocalDate) r[1];
                    return effectiveStart == null || (td != null && !td.isBefore(effectiveStart));
                })
                .toList();

        long completedOrders = 0;
        long cancelledOrders = 0;
        long activeOrders = 0;
        long todayOrders = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        BigDecimal todayRevenue = BigDecimal.ZERO;
        long nonCancelledCount = 0;

        Map<String, Long> paymentBreakdown = new LinkedHashMap<>();
        paymentBreakdown.put("ONLINE_UPI", 0L);
        paymentBreakdown.put("COD", 0L);
        paymentBreakdown.put("UNSPECIFIED", 0L);

        Map<String, Long> statusBreakdown = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            statusBreakdown.put(s.name(), 0L);
        }

        Map<LocalDate, BigDecimal> dailyRevMap = new TreeMap<>();
        Map<LocalDate, Long> dailyCountMap = new TreeMap<>();
        if (startDate != null) {
            LocalDate cursor = startDate;
            while (!cursor.isAfter(today)) {
                dailyRevMap.put(cursor, BigDecimal.ZERO);
                dailyCountMap.put(cursor, 0L);
                cursor = cursor.plusDays(1);
            }
        }

        for (Object[] row : scopedRows) {
            LocalDate tokenDate = (LocalDate) row[1];
            OrderStatus status = (OrderStatus) row[2];
            PaymentMethod paymentMethod = (PaymentMethod) row[3];
            BigDecimal amount = toBigDecimal(row[4]);

            statusBreakdown.merge(status.name(), 1L, Long::sum);
            if (status == OrderStatus.COMPLETED) {
                completedOrders++;
            } else if (status == OrderStatus.CANCELLED) {
                cancelledOrders++;
            } else {
                activeOrders++;
            }

            if (today.equals(tokenDate)) {
                todayOrders++;
                if (status != OrderStatus.CANCELLED) {
                    todayRevenue = todayRevenue.add(amount);
                }
            }

            if (status != OrderStatus.CANCELLED) {
                nonCancelledCount++;
                totalRevenue = totalRevenue.add(amount);

                String payKey = paymentMethod != null ? paymentMethod.name() : "UNSPECIFIED";
                paymentBreakdown.merge(payKey, 1L, Long::sum);

                if (tokenDate != null) {
                    dailyRevMap.merge(tokenDate, amount, BigDecimal::add);
                    dailyCountMap.merge(tokenDate, 1L, Long::sum);
                }
            }
        }

        BigDecimal avgOrderValue = nonCancelledCount > 0
                ? totalRevenue.divide(BigDecimal.valueOf(nonCancelledCount), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<VendorAnalyticsResponse.DailyMetric> dailySeries = new ArrayList<>();
        for (Map.Entry<LocalDate, BigDecimal> entry : dailyRevMap.entrySet()) {
            dailySeries.add(new VendorAnalyticsResponse.DailyMetric(
                    entry.getKey().toString(),
                    dailyCountMap.getOrDefault(entry.getKey(), 0L),
                    entry.getValue()
            ));
        }

        List<VendorAnalyticsResponse.TopProductMetric> topProducts = orderRepository
                .findTopProductMetricsByVendorEmail(vendor.getUser().getEmail())
                .stream()
                .map(row -> new VendorAnalyticsResponse.TopProductMetric(
                        row[0] != null ? ((Number) row[0]).longValue() : null,
                        (String) row[1],
                        row[2] != null ? ((Number) row[2]).longValue() : 0L,
                        toBigDecimal(row[3])
                ))
                .sorted(Comparator.comparingLong(VendorAnalyticsResponse.TopProductMetric::getUnitsSold).reversed())
                .limit(6)
                .toList();

        List<ProductResponse> lowStockProducts = productRepository.findByVendorIdAndDeletedFalse(vendor.getId())
                .stream()
                .filter(p -> p.getStockQuantity() != null && p.getStockQuantity() <= 8)
                .sorted(Comparator.comparingInt(Product::getStockQuantity))
                .map(this::mapProductResponse)
                .toList();

        List<Object[]> ratingRows = reviewRepository.findRatingStatsByVendorId(vendor.getId());
        double avgRating = 0.0;
        long reviewCount = 0L;
        if (ratingRows != null && !ratingRows.isEmpty()) {
            Object[] first = ratingRows.get(0);
            if (first != null && first.length >= 2) {
                avgRating = first[0] != null ? ((Number) first[0]).doubleValue() : 0.0;
                reviewCount = first[1] != null ? ((Number) first[1]).longValue() : 0L;
            }
        }

        VendorAnalyticsResponse response = new VendorAnalyticsResponse();
        response.setRange(range);
        response.setTotalOrders(scopedRows.size());
        response.setCompletedOrders(completedOrders);
        response.setCancelledOrders(cancelledOrders);
        response.setActiveOrders(activeOrders);
        response.setTotalRevenue(totalRevenue);
        response.setAverageOrderValue(avgOrderValue);
        response.setTodayRevenue(todayRevenue);
        response.setTodayOrders(todayOrders);
        response.setAverageRating(Math.round(avgRating * 10.0) / 10.0);
        response.setReviewCount(reviewCount);
        response.setDailySeries(dailySeries);
        response.setTopProducts(topProducts);
        response.setLowStockProducts(lowStockProducts);
        response.setPaymentBreakdown(paymentBreakdown);
        response.setStatusBreakdown(statusBreakdown);
        return response;
    }

    private Vendor getApprovedVendor(String vendorEmail) {
        AppUser user = userRepository.findByEmail(vendorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor account not found"));

        if (user.getRole() != Role.VENDOR) {
            throw new ForbiddenException("Only vendors can access analytics");
        }

        Vendor vendor = vendorRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Vendor profile not found"));

        if (vendor.getApprovalStatus() != VendorStatus.APPROVED) {
            throw new ForbiddenException("Your shop is not approved yet");
        }
        return vendor;
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return new BigDecimal(val.toString());
    }

    private ProductResponse mapProductResponse(Product product) {
        ProductResponse response = new ProductResponse();
        response.setId(product.getId());
        response.setName(product.getName());
        response.setDescription(product.getDescription());
        response.setPrice(product.getPrice());
        response.setImageUrl(product.getImageUrl());
        response.setStockQuantity(product.getStockQuantity());
        response.setAvailable(product.isAvailable());
        response.setVendorId(product.getVendor().getId());
        response.setVendorName(product.getVendor().getShopName());
        response.setCreatedAt(product.getCreatedAt());
        response.setUpdatedAt(product.getUpdatedAt());
        return response;
    }
}
