-- Stockage des fichiers téléversés directement dans PostgreSQL (mode de stockage « database »).
-- Les médias survivent ainsi aux redémarrages d'un hébergement sans disque persistant (ex. offre gratuite Render).
CREATE TABLE media_files (
    file_name  VARCHAR(64) PRIMARY KEY,
    content    BYTEA       NOT NULL,
    size_bytes BIGINT      NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
