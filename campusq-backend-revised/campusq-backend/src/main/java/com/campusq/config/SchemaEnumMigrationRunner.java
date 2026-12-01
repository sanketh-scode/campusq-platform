package com.campusq.config;

import com.campusq.entity.AppUser;
import com.campusq.enums.Role;
import com.campusq.enums.VendorStatus;
import com.campusq.repository.UserRepository;
import com.campusq.repository.VendorRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

@Configuration
public class SchemaEnumMigrationRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaEnumMigrationRunner.class);

    @Bean
    @Order(1)
    CommandLineRunner migrateEnumColumnsToVarchar(
            JdbcTemplate jdbcTemplate,
            UserRepository userRepository,
            VendorRepository vendorRepository) {

        return args -> {
            String[] statements = {
                "ALTER TABLE customer_orders MODIFY COLUMN status VARCHAR(30) NOT NULL",
                "ALTER TABLE customer_orders MODIFY COLUMN hidden_by_student TINYINT(1) NOT NULL DEFAULT 0",
                "ALTER TABLE customer_orders MODIFY COLUMN hidden_by_vendor TINYINT(1) NOT NULL DEFAULT 0",
                "ALTER TABLE users MODIFY COLUMN role VARCHAR(30) NOT NULL",
                "ALTER TABLE users MODIFY COLUMN active TINYINT(1) NOT NULL DEFAULT 1"
            };
            for (String sql : statements) {
                try {
                    jdbcTemplate.execute(sql);
                    log.info("Schema migration step succeeded: {}", sql);
                } catch (Exception ex) {
                    log.warn("Schema migration step skipped ({}): {}", sql, ex.getMessage());
                }
            }

            // If v1->v2 migration added 'active' with default 0, re-activate legitimate accounts once
            List<AppUser> allUsers = userRepository.findAll();
            boolean anyActive = allUsers.stream().anyMatch(AppUser::isActive);

            for (AppUser user : allUsers) {
                if (user.isActive()) {
                    continue;
                }
                if (user.getRole() == Role.SUPER_ADMIN || !anyActive) {
                    boolean isRejectedVendor = user.getRole() == Role.VENDOR
                            && vendorRepository.findByUserId(user.getId())
                                    .map(v -> v.getApprovalStatus() == VendorStatus.REJECTED)
                                    .orElse(false);

                    if (!isRejectedVendor) {
                        user.setActive(true);
                        userRepository.save(user);
                        log.info("Re-activated migrated v1 account: {}", user.getEmail());
                    }
                }
            }
        };
    }
}
