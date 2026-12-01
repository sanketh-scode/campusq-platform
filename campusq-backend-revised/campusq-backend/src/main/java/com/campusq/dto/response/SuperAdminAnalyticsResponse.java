package com.campusq.dto.response;

import java.math.BigDecimal;
import java.util.List;

public class SuperAdminAnalyticsResponse {

    private long totalColleges;
    private long activeColleges;
    private long totalCollegeAdmins;
    private long totalVendors;
    private long totalStudentsAndStaff;
    private long totalOrders;
    private BigDecimal totalRevenue;
    private List<CollegeMetric> collegeStats;

    public static class CollegeMetric {
        private Long collegeId;
        private String collegeName;
        private String collegeCode;
        private boolean active;
        private long vendorsCount;
        private long usersCount;
        private long ordersCount;
        private BigDecimal revenue;

        public Long getCollegeId() {
            return collegeId;
        }

        public void setCollegeId(Long collegeId) {
            this.collegeId = collegeId;
        }

        public String getCollegeName() {
            return collegeName;
        }

        public void setCollegeName(String collegeName) {
            this.collegeName = collegeName;
        }

        public String getCollegeCode() {
            return collegeCode;
        }

        public void setCollegeCode(String collegeCode) {
            this.collegeCode = collegeCode;
        }

        public boolean isActive() {
            return active;
        }

        public void setActive(boolean active) {
            this.active = active;
        }

        public long getVendorsCount() {
            return vendorsCount;
        }

        public void setVendorsCount(long vendorsCount) {
            this.vendorsCount = vendorsCount;
        }

        public long getUsersCount() {
            return usersCount;
        }

        public void setUsersCount(long usersCount) {
            this.usersCount = usersCount;
        }

        public long getOrdersCount() {
            return ordersCount;
        }

        public void setOrdersCount(long ordersCount) {
            this.ordersCount = ordersCount;
        }

        public BigDecimal getRevenue() {
            return revenue;
        }

        public void setRevenue(BigDecimal revenue) {
            this.revenue = revenue;
        }
    }

    public long getTotalColleges() {
        return totalColleges;
    }

    public void setTotalColleges(long totalColleges) {
        this.totalColleges = totalColleges;
    }

    public long getActiveColleges() {
        return activeColleges;
    }

    public void setActiveColleges(long activeColleges) {
        this.activeColleges = activeColleges;
    }

    public long getTotalCollegeAdmins() {
        return totalCollegeAdmins;
    }

    public void setTotalCollegeAdmins(long totalCollegeAdmins) {
        this.totalCollegeAdmins = totalCollegeAdmins;
    }

    public long getTotalVendors() {
        return totalVendors;
    }

    public void setTotalVendors(long totalVendors) {
        this.totalVendors = totalVendors;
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

    public BigDecimal getTotalRevenue() {
        return totalRevenue;
    }

    public void setTotalRevenue(BigDecimal totalRevenue) {
        this.totalRevenue = totalRevenue;
    }

    public List<CollegeMetric> getCollegeStats() {
        return collegeStats;
    }

    public void setCollegeStats(List<CollegeMetric> collegeStats) {
        this.collegeStats = collegeStats;
    }
}
