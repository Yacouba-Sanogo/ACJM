-- Renforcement de la sécurité des comptes :
--  * token_version : incrémenté à chaque changement sensible (mot de passe, rôle, désactivation,
--    double authentification, déconnexion) ; les jetons émis avant sont aussitôt refusés.
--  * totp_* : double authentification par application (TOTP, RFC 6238). Le secret est chiffré (AES-GCM).
ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN password_changed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN totp_secret VARCHAR(255);
ALTER TABLE users ADD COLUMN totp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN totp_last_step BIGINT;
