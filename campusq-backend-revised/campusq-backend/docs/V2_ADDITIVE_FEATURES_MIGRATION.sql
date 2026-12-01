-- CampusQ Additive Schema Migration Reference (MySQL 8)
-- Note: With JPA_DDL_AUTO=update, Hibernate applies these automatically.
-- Use this script if running JPA_DDL_AUTO=validate in production.

ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS pickup_code VARCHAR(16) NULL,
  ADD COLUMN IF NOT EXISTS hidden_by_vendor TINYINT(1) NOT NULL DEFAULT 0;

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
  KEY idx_reviews_vendor_created (vendor_id, created_at),
  CONSTRAINT fk_review_student FOREIGN KEY (student_id) REFERENCES users (id),
  CONSTRAINT fk_review_vendor FOREIGN KEY (vendor_id) REFERENCES vendors (id),
  CONSTRAINT fk_review_order FOREIGN KEY (order_id) REFERENCES customer_orders (id)
);

CREATE TABLE IF NOT EXISTS student_favourites (
  id BIGINT NOT NULL AUTO_INCREMENT,
  student_id BIGINT NOT NULL,
  vendor_id BIGINT NULL,
  product_id BIGINT NULL,
  created_at DATETIME(6) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_fav_student_vendor (student_id, vendor_id),
  UNIQUE KEY uk_fav_student_product (student_id, product_id),
  KEY idx_fav_student_created (student_id, created_at),
  CONSTRAINT fk_fav_student FOREIGN KEY (student_id) REFERENCES users (id),
  CONSTRAINT fk_fav_vendor FOREIGN KEY (vendor_id) REFERENCES vendors (id),
  CONSTRAINT fk_fav_product FOREIGN KEY (product_id) REFERENCES products (id)
);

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
);
