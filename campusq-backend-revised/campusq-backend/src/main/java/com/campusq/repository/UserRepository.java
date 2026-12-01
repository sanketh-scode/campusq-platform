package com.campusq.repository;

import com.campusq.entity.AppUser;
import com.campusq.enums.Role;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByEmail(String email);

    boolean existsByEmail(String email);

    @EntityGraph(attributePaths = {"college"})
    List<AppUser> findByRoleOrderByCreatedAtDesc(Role role);

    List<AppUser> findByCollegeIdAndRole(Long collegeId, Role role);

    @EntityGraph(attributePaths = {"college"})
    List<AppUser> findByCollegeIdAndRoleInOrderByCreatedAtDesc(Long collegeId, List<Role> roles);

    long countByCollegeIdAndRoleIn(Long collegeId, List<Role> roles);

    long countByRoleIn(List<Role> roles);

    @Query("SELECT c.id, COUNT(u) FROM AppUser u JOIN u.college c WHERE u.role IN :roles GROUP BY c.id")
    List<Object[]> countUsersByCollegeAndRoles(@Param("roles") List<Role> roles);
}
