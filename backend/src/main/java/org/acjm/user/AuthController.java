package org.acjm.user;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.acjm.common.ClientIp;
import org.springframework.http.HttpStatus;
import org.acjm.user.UserDtos.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentification")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final ClientIp clientIp;

    public AuthController(AuthService authService, UserService userService, ClientIp clientIp) {
        this.authService = authService;
        this.userService = userService;
        this.clientIp = clientIp;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        return authService.login(req, clientIp.of(http));
    }

    @GetMapping("/me")
    public UserDto me() {
        return userService.me();
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout() {
        authService.logout();
    }

    @PostMapping("/change-password")
    public LoginResponse changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        return authService.changeOwnPassword(req);
    }

    @PostMapping("/2fa/setup")
    public TwoFactorSetupResponse setupTwoFactor(@Valid @RequestBody TwoFactorSetupRequest req) {
        return authService.setupTwoFactor(req);
    }

    @PostMapping("/2fa/enable")
    public LoginResponse enableTwoFactor(@Valid @RequestBody TwoFactorCodeRequest req) {
        return authService.enableTwoFactor(req);
    }

    @PostMapping("/2fa/disable")
    public LoginResponse disableTwoFactor(@Valid @RequestBody TwoFactorDisableRequest req) {
        return authService.disableTwoFactor(req);
    }
}
