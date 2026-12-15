package org.acjm.user;

import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class UserDtos {
    private UserDtos() {}

    public record LoginRequest(
            @NotBlank(message = "L'e-mail est obligatoire") @Email(message = "Format d'e-mail incorrect") String email,
            @NotBlank(message = "Le mot de passe est obligatoire") String password) {}

    public record LoginResponse(String token, OffsetDateTime expiresAt, UserDto user) {}

    public record UserDto(UUID id, String fullName, String email, boolean active, List<String> roles,
                          OffsetDateTime lastLoginAt, OffsetDateTime createdAt) {
        public static UserDto of(User u) {
            return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.isActive(),
                    u.getRoles().stream().map(Role::getName).sorted().toList(), u.getLastLoginAt(), u.getCreatedAt());
        }
    }

    public record CreateUserRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150) String fullName,
            @NotBlank(message = "L'e-mail est obligatoire") @Email(message = "Format d'e-mail incorrect") @Size(max = 190) String email,
            @NotBlank(message = "Le mot de passe est obligatoire")
            @Size(min = 10, max = 100, message = "Le mot de passe doit contenir au moins 10 caractères") String password,
            @NotEmpty(message = "Au moins un rôle est requis") Set<@Pattern(regexp = "ADMIN|EDITOR") String> roles) {}

    public record UpdateUserRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150) String fullName,
            @NotEmpty(message = "Au moins un rôle est requis") Set<@Pattern(regexp = "ADMIN|EDITOR") String> roles,
            Boolean active,
            @Size(min = 10, max = 100, message = "Le mot de passe doit contenir au moins 10 caractères") String password) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 10, max = 100, message = "Le mot de passe doit contenir au moins 10 caractères") String newPassword) {}
}
