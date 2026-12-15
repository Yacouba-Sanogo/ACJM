package org.acjm.security;

import java.util.UUID;

/** Principal placé dans le contexte de sécurité après validation du jeton. */
public record AuthenticatedUser(UUID id, String email, String fullName) {}
