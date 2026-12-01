package com.campusq.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;

/**
 * Ensures additive V2 tables/columns exist on MySQL before Hibernate EntityManagerFactory
 * validates schema (even if JPA_DDL_AUTO=validate or none is active in production).
 */
@Component
public class SchemaPreInitConfig implements BeanPostProcessor {

    private static final Logger log = LoggerFactory.getLogger(SchemaPreInitConfig.class);
    private boolean initialized = false;

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) throws BeansException {
        if (!initialized && bean instanceof DataSource dataSource) {
            initialized = true;
            ensureAdditiveSchema(dataSource);
        }
        return bean;
    }

    private void ensureAdditiveSchema(DataSource dataSource) {
        try (Connection conn = dataSource.getConnection()) {
            DatabaseMetaData meta = conn.getMetaData();
            String product = meta.getDatabaseProductName();
            if (product == null || !product.toLowerCase().contains("mysql")) {
                return;
            }

            try (Statement st = conn.createStatement()) {
                st.execute("""
                    CREATE TABLE IF NOT EXISTS vendor_reviews (
                      id BIGINT NOT NULL AUTO_INCREMENT,
                      student_id BIGINT NOT NULL,
                      vendor_id BIGINT NOT NULL,
                      order_id BIGINT NOT NULL,
                      rating INT NOT NULL,
                      comment VARCHAR(600) NULL,
                      vendor_reply VARCHAR(600) NULL,
                      replied_at DATETIME(6) NULL,
                      created_at DATETIME(6) NULL,
                      updated_at DATETIME(6) NULL,
                      PRIMARY KEY (id),
                      UNIQUE KEY uk_review_order (order_id),
                      KEY idx_reviews_vendor_created (vendor_id, created_at)
                    )
                """);

                st.execute("""
                    CREATE TABLE IF NOT EXISTS student_favourites (
                      id BIGINT NOT NULL AUTO_INCREMENT,
                      student_id BIGINT NOT NULL,
                      vendor_id BIGINT NULL,
                      product_id BIGINT NULL,
                      created_at DATETIME(6) NULL,
                      PRIMARY KEY (id),
                      UNIQUE KEY uk_fav_student_vendor (student_id, vendor_id),
                      UNIQUE KEY uk_fav_student_product (student_id, product_id),
                      KEY idx_fav_student_created (student_id, created_at)
                    )
                """);

                st.execute("""
                    CREATE TABLE IF NOT EXISTS audit_logs (
                      id BIGINT NOT NULL AUTO_INCREMENT,
                      actor_email VARCHAR(150) NOT NULL,
                      actor_role VARCHAR(30) NOT NULL,
                      college_id BIGINT NULL,
                      action VARCHAR(80) NOT NULL,
                      target_type VARCHAR(50) NOT NULL,
                      target_id BIGINT NULL,
                      details VARCHAR(500) NULL,
                      created_at DATETIME(6) NOT NULL,
                      PRIMARY KEY (id),
                      KEY idx_audit_college_created (college_id, created_at),
                      KEY idx_audit_created (created_at)
                    )
                """);
            }

            if (tableExists(conn, "customer_orders")) {
                ensureColumn(conn, "customer_orders", "pickup_code", "VARCHAR(16) NULL");
                ensureColumn(conn, "customer_orders", "hidden_by_student", "TINYINT(1) NOT NULL DEFAULT 0");
                ensureColumn(conn, "customer_orders", "hidden_by_vendor", "TINYINT(1) NOT NULL DEFAULT 0");
            }
        } catch (Exception ex) {
            log.warn("Pre-schema initialization check skipped: {}", ex.getMessage());
        }
    }

    private boolean tableExists(Connection conn, String tableName) throws Exception {
        String sql = "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, tableName);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    private void ensureColumn(Connection conn, String tableName, String columnName, String definition) throws Exception {
        String sql = "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, tableName);
            ps.setString(2, columnName);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next() && rs.getInt(1) == 0) {
                    try (Statement st = conn.createStatement()) {
                        st.execute("ALTER TABLE " + tableName + " ADD COLUMN " + columnName + " " + definition);
                        log.info("Added missing column {}.{}", tableName, columnName);
                    }
                }
            }
        }
    }
}
