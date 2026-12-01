package com.campusq.repository;

import com.campusq.entity.StudentFavourite;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentFavouriteRepository extends JpaRepository<StudentFavourite, Long> {

    @EntityGraph(attributePaths = {"vendor", "vendor.user", "vendor.user.college", "product", "product.vendor"})
    List<StudentFavourite> findByStudentEmailOrderByCreatedAtDesc(String email);

    Optional<StudentFavourite> findByStudentIdAndVendorId(Long studentId, Long vendorId);

    Optional<StudentFavourite> findByStudentIdAndProductId(Long studentId, Long productId);
}
