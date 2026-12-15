-- =====================================================================
--  ACJM — Schéma initial
--  Compatible PostgreSQL (production) et H2 mode PostgreSQL (tests).
-- =====================================================================

CREATE TABLE roles (
    id   UUID PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE users (
    id            UUID PRIMARY KEY,
    full_name     VARCHAR(150) NOT NULL,
    email         VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE media (
    id                UUID PRIMARY KEY,
    file_name         VARCHAR(200),
    original_name     VARCHAR(255),
    content_type      VARCHAR(100),
    size_bytes        BIGINT,
    media_type        VARCHAR(20)  NOT NULL,
    external_url      VARCHAR(500),
    alt_text          VARCHAR(255),
    caption           VARCHAR(500),
    in_gallery        BOOLEAN      NOT NULL DEFAULT FALSE,
    uploaded_by       UUID REFERENCES users (id) ON DELETE SET NULL,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_media_gallery ON media (in_gallery, created_at);

CREATE TABLE categories (
    id          UUID PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    slug        VARCHAR(120) NOT NULL UNIQUE,
    description VARCHAR(500),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE articles (
    id              UUID PRIMARY KEY,
    title           VARCHAR(200) NOT NULL,
    slug            VARCHAR(220) NOT NULL UNIQUE,
    summary         VARCHAR(500),
    body            TEXT,
    status          VARCHAR(20)  NOT NULL,
    category_id     UUID REFERENCES categories (id) ON DELETE SET NULL,
    author_id       UUID REFERENCES users (id) ON DELETE SET NULL,
    cover_media_id  UUID REFERENCES media (id) ON DELETE SET NULL,
    seo_title       VARCHAR(200),
    seo_description VARCHAR(300),
    published_at    TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_articles_status_pub ON articles (status, published_at);
CREATE INDEX idx_articles_title ON articles (title);

CREATE TABLE projects (
    id              UUID PRIMARY KEY,
    title           VARCHAR(200) NOT NULL,
    slug            VARCHAR(220) NOT NULL UNIQUE,
    summary         VARCHAR(500),
    description     TEXT,
    objectives      TEXT,
    results         TEXT,
    location        VARCHAR(200),
    start_date      DATE,
    end_date        DATE,
    phase           VARCHAR(20)  NOT NULL DEFAULT 'ONGOING',
    featured        BOOLEAN      NOT NULL DEFAULT FALSE,
    status          VARCHAR(20)  NOT NULL,
    author_id       UUID REFERENCES users (id) ON DELETE SET NULL,
    cover_media_id  UUID REFERENCES media (id) ON DELETE SET NULL,
    seo_title       VARCHAR(200),
    seo_description VARCHAR(300),
    published_at    TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_projects_status_pub ON projects (status, published_at);
CREATE INDEX idx_projects_title ON projects (title);

CREATE TABLE activities (
    id              UUID PRIMARY KEY,
    project_id      UUID REFERENCES projects (id) ON DELETE SET NULL,
    title           VARCHAR(200) NOT NULL,
    slug            VARCHAR(220) NOT NULL UNIQUE,
    summary         VARCHAR(500),
    description     TEXT,
    event_date      DATE,
    event_time      VARCHAR(20),
    location        VARCHAR(200),
    status          VARCHAR(20)  NOT NULL,
    author_id       UUID REFERENCES users (id) ON DELETE SET NULL,
    cover_media_id  UUID REFERENCES media (id) ON DELETE SET NULL,
    published_at    TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_activities_status_date ON activities (status, event_date);

CREATE TABLE article_media (
    content_id    UUID NOT NULL REFERENCES articles (id) ON DELETE CASCADE,
    media_id      UUID NOT NULL REFERENCES media (id) ON DELETE CASCADE,
    display_order INT  NOT NULL,
    PRIMARY KEY (content_id, display_order)
);

CREATE TABLE project_media (
    content_id    UUID NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    media_id      UUID NOT NULL REFERENCES media (id) ON DELETE CASCADE,
    display_order INT  NOT NULL,
    PRIMARY KEY (content_id, display_order)
);

CREATE TABLE activity_media (
    content_id    UUID NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
    media_id      UUID NOT NULL REFERENCES media (id) ON DELETE CASCADE,
    display_order INT  NOT NULL,
    PRIMARY KEY (content_id, display_order)
);

CREATE TABLE missions (
    id            UUID PRIMARY KEY,
    title         VARCHAR(150) NOT NULL,
    summary       VARCHAR(300),
    description   TEXT,
    icon          VARCHAR(40),
    display_order INT          NOT NULL DEFAULT 0,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE partners (
    id            UUID PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    description   VARCHAR(1000),
    logo_media_id UUID REFERENCES media (id) ON DELETE SET NULL,
    website_url   VARCHAR(300),
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    display_order INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE contact_messages (
    id             UUID PRIMARY KEY,
    reference      VARCHAR(30)  NOT NULL UNIQUE,
    name           VARCHAR(150) NOT NULL,
    email          VARCHAR(190) NOT NULL,
    phone          VARCHAR(40),
    subject        VARCHAR(200) NOT NULL,
    message        TEXT         NOT NULL,
    status         VARCHAR(20)  NOT NULL,
    internal_note  TEXT,
    processed_by   UUID REFERENCES users (id) ON DELETE SET NULL,
    processed_at   TIMESTAMP WITH TIME ZONE,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_contact_status ON contact_messages (status, created_at);

CREATE TABLE membership_requests (
    id             UUID PRIMARY KEY,
    reference      VARCHAR(30)  NOT NULL UNIQUE,
    full_name      VARCHAR(150) NOT NULL,
    email          VARCHAR(190) NOT NULL,
    phone          VARCHAR(40)  NOT NULL,
    location       VARCHAR(150) NOT NULL,
    occupation     VARCHAR(150),
    motivation     TEXT         NOT NULL,
    consent_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    status         VARCHAR(30)  NOT NULL,
    internal_note  TEXT,
    reviewed_by    UUID REFERENCES users (id) ON DELETE SET NULL,
    reviewed_at    TIMESTAMP WITH TIME ZONE,
    submitted_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at     TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_membership_status ON membership_requests (status, submitted_at);
CREATE INDEX idx_membership_email ON membership_requests (email);

CREATE TABLE membership_request_events (
    id          UUID PRIMARY KEY,
    request_id  UUID        NOT NULL REFERENCES membership_requests (id) ON DELETE CASCADE,
    from_status VARCHAR(30),
    to_status   VARCHAR(30) NOT NULL,
    note        TEXT,
    actor_id    UUID REFERENCES users (id) ON DELETE SET NULL,
    actor_name  VARCHAR(150),
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY,
    user_id     UUID,
    user_email  VARCHAR(190),
    action      VARCHAR(60)  NOT NULL,
    entity_type VARCHAR(60),
    entity_id   VARCHAR(60),
    metadata    TEXT,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_audit_created ON audit_logs (created_at);

CREATE TABLE site_settings (
    setting_key   VARCHAR(80) PRIMARY KEY,
    setting_value TEXT,
    is_public     BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL
);
