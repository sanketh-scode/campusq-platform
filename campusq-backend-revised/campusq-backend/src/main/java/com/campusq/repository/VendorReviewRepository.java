package com.campusq.repository;

import com.campusq.entity.VendorReview;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VendorReviewRepository extends JpaRepository<VendorReview, Long> {

    @EntityGraph(attributePaths = {"order", "vendor", "student"})
    List<VendorReview> findByVendorIdOrderByCreatedAtDesc(Long vendorId);

    boolean existsByOrderId(Long orderId);

    Optional<VendorReview> findByOrderId(Long orderId);

    @Query("SELECT r.order.id FROM VendorReview r JOIN r.student s WHERE s.email = :email")
    List<Long> findReviewedOrderIdsByStudentEmail(@Param("email") String email);

    @Query("SELECT AVG(r.rating), COUNT(r) FROM VendorReview r WHERE r.vendor.id = :vendorId")
    List<Object[]> findRatingStatsByVendorId(@Param("vendorId") Long vendorId);

    @Query("SELECT v.id, AVG(r.rating), COUNT(r) FROM VendorReview r JOIN r.vendor v WHERE v.id IN :vendorIds GROUP BY v.id")
    List<Object[]> findRatingStatsByVendorIds(@Param("vendorIds") List<Long> vendorIds);
}
