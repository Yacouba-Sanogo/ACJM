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
            @NotBlank(message = "Le mot de passe est obligatoire") @Size(max = 128) String password,
            @Size(max = 10) String totpCode) {}

    public record LoginResponse(String token, OffsetDateTime expiresAt, UserDto user) {}

    public record UserDto(UUID id, String fullName, String email, boolean active, List<String> roles,
                          OffsetDateTime lastLoginAt, OffsetDateTime createdAt, boolean twoFactorEnabled,
                          OffsetDateTime passwordChangedAt) {
        public static UserDto of(User u) {
            return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.isActive(),
                    u.getRoles().stream().map(Role::getName).sorted().toList(), u.getLastLoginAt(), u.getCreatedAt(),
                    u.isTotpEnabled(), u.getPasswordChangedAt());
        }
    }

    public record CreateUserRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150) String fullName,
            @NotBlank(message = "L'e-mail est obligatoire") @Email(message = "Format d'e-mail incorrect") @Size(max = 190) String email,
            @NotBlank(message = "Le mot de passe est obligatoire")
            @Size(min = 12, max = 128, message = "Le mot de passe doit contenir au moins 12 caractères") String password,
            @NotEmpty(message = "Au moins un rôle est requis") Set<@Pattern(regexp = "ADMIN|EDITOR") String> roles) {}

    public record UpdateUserRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150) String fullName,
            @NotEmpty(message = "Au moins un rôle est requis") Set<@Pattern(regexp = "ADMIN|EDITOR") String> roles,
            Boolean active,
            Boolean resetTwoFactor,
            @Size(min = 12, max = 128, message = "Le mot de passe doit contenir au moins 12 caractères") String password) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 12, max = 128, message = "Le mot de passe doit contenir au moins 12 caractères") String newPassword) {}

    public record TwoFactorSetupRequest(@NotBlank @Size(max = 128) String password) {}

    public record TwoFactorSetupResponse(String secret, String otpauthUri) {}

    public record TwoFactorCodeRequest(@NotBlank @Size(max = 10) String code) {}

    public record TwoFactorDisableRequest(@NotBlank @Size(max = 128) String password, @NotBlank @Size(max = 10) String code) {}
}
