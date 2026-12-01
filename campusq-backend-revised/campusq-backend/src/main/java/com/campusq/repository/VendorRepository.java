package com.campusq.repository;

import com.campusq.entity.Vendor;
import com.campusq.enums.VendorStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VendorRepository extends JpaRepository<Vendor, Long> {

    Optional<Vendor> findByUserId(Long userId);

    List<Vendor> findByApprovalStatus(VendorStatus approvalStatus);

    List<Vendor> findByApprovalStatusAndAvailableTrue(VendorStatus approvalStatus);

    @EntityGraph(attributePaths = {"user", "user.college"})
    List<Vendor> findByUserCollegeId(Long collegeId);

    @EntityGraph(attributePaths = {"user", "user.college"})
    List<Vendor> findByUserCollegeIdAndApprovalStatus(
            Long collegeId,
            VendorStatus approvalStatus
    );

    @EntityGraph(attributePaths = {"user", "user.college"})
    List<Vendor> findByUserCollegeIdAndApprovalStatusAndAvailableTrue(
            Long collegeId,
            VendorStatus approvalStatus
    );

    Optional<Vendor> findByIdAndUserCollegeId(
            Long vendorId,
            Long collegeId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Vendor v WHERE v.id = :vendorId")
    Optional<Vendor> findByIdForUpdate(@Param("vendorId") Long vendorId);

    @Query("SELECT c.id, COUNT(v) FROM Vendor v JOIN v.user u JOIN u.college c GROUP BY c.id")
    List<Object[]> countVendorsByCollege();

    @Query("SELECT v.id, v.shopName, v.approvalStatus, v.available FROM Vendor v JOIN v.user u JOIN u.college c WHERE c.id = :collegeId")
    List<Object[]> findVendorMetricsByCollegeId(@Param("collegeId") Long collegeId);
}
