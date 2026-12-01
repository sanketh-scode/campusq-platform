package com.campusq.repository;

import com.campusq.entity.CustomerOrder;
import com.campusq.enums.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {

    List<CustomerOrder> findByStudentId(Long studentId);

    List<CustomerOrder> findByStudentEmailOrderByCreatedAtDesc(String email);

    @EntityGraph(attributePaths = {"student", "vendor", "vendor.user", "vendor.user.college", "orderItems", "orderItems.product"})
    List<CustomerOrder> findByStudentEmailAndHiddenByStudentFalseOrderByCreatedAtDesc(String email);

    List<CustomerOrder> findByStudentEmailAndHiddenByStudentFalseAndStatusIn(
            String email,
            List<OrderStatus> statuses
    );

    List<CustomerOrder> findByVendorId(Long vendorId);

    List<CustomerOrder> findByVendorUserEmailOrderByCreatedAtDesc(String email);

    @EntityGraph(attributePaths = {"student", "vendor", "vendor.user", "vendor.user.college", "orderItems", "orderItems.product"})
    List<CustomerOrder> findByVendorUserEmailAndHiddenByVendorFalseOrderByCreatedAtDesc(String email);

    List<CustomerOrder> findByVendorUserEmailAndHiddenByVendorFalseAndStatusIn(
            String email,
            List<OrderStatus> statuses
    );

    List<CustomerOrder> findByVendorIdAndStatus(Long vendorId, OrderStatus status);

    List<CustomerOrder> findByVendorIdAndTokenDateOrderByTokenNumberAsc(
            Long vendorId,
            LocalDate tokenDate
    );

    Optional<CustomerOrder> findByIdAndStudentEmail(Long orderId, String studentEmail);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM CustomerOrder o WHERE o.id = :orderId")
    Optional<CustomerOrder> findByIdForUpdate(@Param("orderId") Long orderId);

    long countByVendorIdAndStatusIn(Long vendorId, List<OrderStatus> statuses);

    @EntityGraph(attributePaths = {"student", "vendor", "orderItems"})
    List<CustomerOrder> findByVendorUserCollegeIdOrderByCreatedAtDesc(Long collegeId);

    Optional<CustomerOrder> findFirstByVendorIdAndPickupCodeIgnoreCaseOrderByCreatedAtDesc(
            Long vendorId,
            String pickupCode
    );

    @Query("SELECT v.id, COUNT(o) FROM CustomerOrder o JOIN o.vendor v WHERE v.id IN :vendorIds AND o.status IN :statuses GROUP BY v.id")
    List<Object[]> countActiveOrdersByVendorIds(@Param("vendorIds") List<Long> vendorIds, @Param("statuses") List<OrderStatus> statuses);

    // Lightweight aggregate & projection queries with explicit JOINs (no MEDIUMTEXT blobs)
    @Query("SELECT o.id, o.tokenDate, o.status, o.paymentMethod, o.totalAmount FROM CustomerOrder o JOIN o.vendor v JOIN v.user u WHERE u.email = :email")
    List<Object[]> findOrderMetricsByVendorEmail(@Param("email") String email);

    @Query("""
        SELECT p.id, oi.productName, SUM(oi.quantity), SUM(oi.subtotal)
        FROM OrderItem oi
        JOIN oi.order o
        JOIN o.vendor v
        JOIN v.user u
        LEFT JOIN oi.product p
        WHERE u.email = :email
        AND o.status <> com.campusq.enums.OrderStatus.CANCELLED
        GROUP BY p.id, oi.productName
    """)
    List<Object[]> findTopProductMetricsByVendorEmail(@Param("email") String email);

    @Query("SELECT v.id, o.status, o.totalAmount FROM CustomerOrder o JOIN o.vendor v JOIN v.user u JOIN u.college c WHERE c.id = :collegeId")
    List<Object[]> findOrderMetricsByCollegeId(@Param("collegeId") Long collegeId);

    @Query("SELECT s.id, COUNT(o) FROM CustomerOrder o JOIN o.student s JOIN o.vendor v JOIN v.user u JOIN u.college c WHERE c.id = :collegeId GROUP BY s.id")
    List<Object[]> countOrdersByStudentInCollege(@Param("collegeId") Long collegeId);

    @Query("""
        SELECT c.id, COUNT(o),
               SUM(CASE WHEN o.status <> com.campusq.enums.OrderStatus.CANCELLED THEN o.totalAmount ELSE NULL END)
        FROM CustomerOrder o
        JOIN o.vendor v
        JOIN v.user u
        JOIN u.college c
        GROUP BY c.id
    """)
    List<Object[]> findPlatformOrderMetricsByCollege();
}
