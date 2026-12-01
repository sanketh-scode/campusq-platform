package com.campusq.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class VendorAnalyticsResponse {

    private String range;
    private long totalOrders;
    private long completedOrders;
    private long cancelledOrders;
    private long activeOrders;
    private BigDecimal totalRevenue;
    private BigDecimal averageOrderValue;
    private BigDecimal todayRevenue;
    private long todayOrders;
    private Double averageRating;
    private long reviewCount;
    private List<DailyMetric> dailySeries;
    private List<TopProductMetric> topProducts;
    private List<ProductResponse> lowStockProducts;
    private Map<String, Long> paymentBreakdown;
    private Map<String, Long> statusBreakdown;

    public static class DailyMetric {
        private String date;
        private long orders;
        private BigDecimal revenue;

        public DailyMetric() {
        }

        public DailyMetric(String date, long orders, BigDecimal revenue) {
            this.date = date;
            this.orders = orders;
            this.revenue = revenue;
        }

        public String getDate() {
            return date;
        }

        public void setDate(String date) {
            this.date = date;
        }

        public long getOrders() {
            return orders;
        }

        public void setOrders(long orders) {
            this.orders = orders;
        }

        public BigDecimal getRevenue() {
            return revenue;
        }

        public void setRevenue(BigDecimal revenue) {
            this.revenue = revenue;
        }
    }

    public static class TopProductMetric {
        private Long productId;
        private String productName;
        private long unitsSold;
        private BigDecimal revenue;

        public TopProductMetric() {
        }

        public TopProductMetric(Long productId, String productName, long unitsSold, BigDecimal revenue) {
            this.productId = productId;
            this.productName = productName;
            this.unitsSold = unitsSold;
            this.revenue = revenue;
        }

        public Long getProductId() {
            return productId;
        }

        public void setProductId(Long productId) {
            this.productId = productId;
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public long getUnitsSold() {
            return unitsSold;
        }

        public void setUnitsSold(long unitsSold) {
            this.unitsSold = unitsSold;
        }

        public BigDecimal getRevenue() {
            return revenue;
        }

        public void setRevenue(BigDecimal revenue) {
            this.revenue = revenue;
        }
    }

    public String getRange() {
        return range;
    }

    public void setRange(String range) {
        this.range = range;
    }

    public long getTotalOrders() {
        return totalOrders;
    }

    public void setTotalOrders(long totalOrders) {
        this.totalOrders = totalOrders;
    }

    public long getCompletedOrders() {
        return completedOrders;
    }

    public void setCompletedOrders(long completedOrders) {
        this.completedOrders = completedOrders;
    }

    public long getCancelledOrders() {
        return cancelledOrders;
    }

    public void setCancelledOrders(long cancelledOrders) {
        this.cancelledOrders = cancelledOrders;
    }

    public long getActiveOrders() {
        return activeOrders;
    }

    public void setActiveOrders(long activeOrders) {
        this.activeOrders = activeOrders;
    }

    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }

    public void setTotalRevenue(BigDecimal totalRevenue) {
        this.totalRevenue = totalRevenue;
    }

    public BigDecimal getAverageOrderValue() {
        return averageOrderValue;
    }

    public void setAverageOrderValue(BigDecimal averageOrderValue) {
        this.averageOrderValue = averageOrderValue;
    }

    public BigDecimal getTodayRevenue() {
        return todayRevenue;
    }

    public void setTodayRevenue(BigDecimal todayRevenue) {
        this.todayRevenue = todayRevenue;
    }

    public long getTodayOrders() {
        return todayOrders;
    }

    public void setTodayOrders(long todayOrders) {
        this.todayOrders = todayOrders;
    }

    public Double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(Double averageRating) {
        this.averageRating = averageRating;
    }

    public long getReviewCount() {
        return reviewCount;
    }

    public void setReviewCount(long reviewCount) {
        this.reviewCount = reviewCount;
    }

    public List<DailyMetric> getDailySeries() {
        return dailySeries;
    }

    public void setDailySeries(List<DailyMetric> dailySeries) {
        this.dailySeries = dailySeries;
    }

    public List<TopProductMetric> getTopProducts() {
        return topProducts;
    }

    public void setTopProducts(List<TopProductMetric> topProducts) {
        this.topProducts = topProducts;
    }

    public List<ProductResponse> getLowStockProducts() {
        return lowStockProducts;
    }

    public void setLowStockProducts(List<ProductResponse> lowStockProducts) {
        this.lowStockProducts = lowStockProducts;
    }

    public Map<String, Long> getPaymentBreakdown() {
        return paymentBreakdown;
    }

    public void setPaymentBreakdown(Map<String, Long> paymentBreakdown) {
        this.paymentBreakdown = paymentBreakdown;
    }

    public Map<String, Long> getStatusBreakdown() {
        return statusBreakdown;
    }

    public void setStatusBreakdown(Map<String, Long> statusBreakdown) {
        this.statusBreakdown = statusBreakdown;
    }
}
