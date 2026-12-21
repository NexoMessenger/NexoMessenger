-- NEXORA CLOUD · Начальные данные (промокоды).
-- Цены услуг хранятся в KV (platform:config) и дублируются в workers/api.js DEFAULT_CONFIG.
-- Ссылки DonationAlerts/Boosty задаёт владелец платформы в админ-панели.

INSERT OR IGNORE INTO promo_codes (code, discount_pct) VALUES ('NEXORA10', 10);
INSERT OR IGNORE INTO promo_codes (code, discount_pct) VALUES ('START15', 15);
