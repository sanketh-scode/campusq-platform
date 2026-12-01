package com.campusq.dto.response;

import java.math.BigDecimal;
import java.util.List;

public class AdminOverviewResponse {

    private long totalVendors;
    private long pendingVendors;
    private long approvedVendors;
    private long totalStudentsAndStaff;
    private long totalOrders;
    private long activeOrders;
    private long openComplaints;
    private BigDecimal totalRevenue;
    private List<VendorPerformanceMetric> vendorPerformance;

    public static class VendorPerformanceMetric {
        private Long vendorId;
        private String shopName;
        private String approvalStatus;
        private boolean available;
        private long totalOrders;
        private long completedOrders;
        private BigDecimal revenue;
        private Double averageRating;
        private long reviewCount;

        public Long getVendorId() {
            return vendorId;
        }

        public void setVendorId(Long vendorId) {
            this.vendorId = vendorId;
        }

        public String getShopName() {
            return shopName;
        }

        public void setShopName(String shopName) {
            this.shopName = shopName;
        }

        public String getApprovalStatus() {
            return approvalStatus;
        }

        public void setApprovalStatus(String approvalStatus) {
            this.approvalStatus = approvalStatus;
        }

        public boolean isAvailable() {
            return available;
        }

        public void setAvailable(boolean available) {
            this.available = available;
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

        public BigDecimal getRevenue() {
            return revenue;
        }

        public void setRevenue(BigDecimal revenue) {
            this.revenue = revenue;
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
    }

    public long getTotalVendors() {
        return totalVendors;
    }

    public void setTotalVendors(long totalVendors) {
        this.totalVendors = totalVendors;
    }

    public long getPendingVendors() {
        return pendingVendors;
    }

    public void setPendingVendors(long pendingVendors) {
        this.pendingVendors = pendingVendors;
    }

    public long getApprovedVendors() {
        return approvedVendors;
    }

    public void setApprovedVendors(long approvedVendors) {
        this.approvedVendors = approvedVendors;
    }

    public long getTotalStudentsAndStaff() {
        return totalStudentsAndStaff;
    }

    public void setTotalStudentsAndStaff(long totalStudentsAndStaff) {
        this.totalStudentsAndStaff = totalStudentsAndStaff;
    }

    public long getTotalOrders() {
        return totalOrders;
    }

    public void setTotalOrders(long totalOrders) {
        this.totalOrders = totalOrders;
    }

    public long getActiveOrders() {
        return activeOrders;
    }

    public void setActiveOrders(long activeOrders) {
        this.activeOrders = activeOrders;
    }

    public long getOpenComplaints() {
        return openComplaints;
    }

    public void setOpenComplaints(long openComplaints) {
        this.openComplaints = openComplaints;
    }

    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }

    public void setTotalRevenue(BigDecimal totalRevenue) {
        this.totalRevenue = totalRevenue;
    }

    public List<VendorPerformanceMetric> getVendorPerformance() {
        return vendorPerformance;
    }

    public void setVendorPerformance(List<VendorPerformanceMetric> vendorPerformance) {
        this.vendorPerformance = vendorPerformance;
    }
}
