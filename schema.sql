CREATE DATABASE IF NOT EXISTS ncc_tactical
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ncc_tactical;

CREATE TABLE IF NOT EXISTS wings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wing_key ENUM('army','navy','air') NOT NULL UNIQUE,
  label VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS cadets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wing_key ENUM('army','navy','air') NOT NULL,
  name VARCHAR(120) NOT NULL,
  rank_name VARCHAR(80) NOT NULL DEFAULT 'Cadet',
  points INT NOT NULL DEFAULT 0,
  attendance_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  badge ENUM('gold','silver','bronze') NOT NULL DEFAULT 'bronze',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_cadets_wing (wing_key)
);

CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wing_key ENUM('army','navy','air') NOT NULL,
  cadet_name VARCHAR(120) NOT NULL,
  rank_name VARCHAR(80) NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('present','absent') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_attendance_wing_date (wing_key, attendance_date)
);

CREATE TABLE IF NOT EXISTS camps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  location VARCHAR(160) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  camp_type ENUM('training','adventure','national') NOT NULL,
  wing_keys JSON NOT NULL,
  eligibility VARCHAR(100) NOT NULL,
  icon VARCHAR(80) NOT NULL DEFAULT 'fa-tent',
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS camp_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  camp_id INT NOT NULL,
  wing_key ENUM('army','navy','air') NOT NULL,
  cadet_name VARCHAR(120) NOT NULL,
  regimental_no VARCHAR(80) NOT NULL,
  reason TEXT,
  application_status ENUM('submitted','reviewed','approved','rejected') NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_application_camp FOREIGN KEY (camp_id) REFERENCES camps(id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wing_key ENUM('army','navy','air') NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  rank_name VARCHAR(80) NOT NULL,
  unit_name VARCHAR(160) NOT NULL,
  email VARCHAR(160) NOT NULL,
  reg_no VARCHAR(100) NOT NULL,
  joined_year INT NOT NULL
);

CREATE TABLE IF NOT EXISTS fitness_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  wing_key ENUM('army','navy','air') NOT NULL,
  log_type ENUM('run','pushup','bmi') NOT NULL,
  distance_km DECIMAL(7,2) NULL,
  duration_minutes DECIMAL(7,2) NULL,
  pace DECIMAL(7,2) NULL,
  sets_count INT NULL,
  reps_per_set INT NULL,
  total_reps INT NULL,
  height_cm DECIMAL(6,2) NULL,
  weight_kg DECIMAL(6,2) NULL,
  bmi_value DECIMAL(5,2) NULL,
  bmi_category VARCHAR(40) NULL,
  logged_on DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_fitness_wing_type (wing_key, log_type)
);
