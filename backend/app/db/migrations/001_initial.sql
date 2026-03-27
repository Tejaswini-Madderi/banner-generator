-- Migration 001: Initial schema
-- Creates users and campaign_history tables

CREATE TABLE IF NOT EXISTS users (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    email      VARCHAR(255) NOT NULL UNIQUE,
    password   VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campaign_history (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT          NOT NULL,
    campaign_name VARCHAR(255) NOT NULL,
    platform      VARCHAR(50)  NOT NULL,
    tone          VARCHAR(50)  NOT NULL,
    audience      VARCHAR(50)  NOT NULL,
    emotion       VARCHAR(50)  NOT NULL,
    banners       JSON         NOT NULL,
    images        JSON         NOT NULL,
    score         INT          NOT NULL,
    timeline      JSON,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_created (user_id, created_at DESC)
);
