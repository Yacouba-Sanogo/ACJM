package org.acjm.membership;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.acjm.common.ClientIp;
import org.acjm.common.PageResponse;
import org.acjm.common.PublicFormGuard;
import org.acjm.common.References;
import org.acjm.membership.MembershipService.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@Tag(name = "Adhésions")
public class MembershipController {

    private final MembershipService service;
    private final PublicFormGuard guard;

    public MembershipController(MembershipService service, PublicFormGuard guard) {
        this.service = service;
        this.guard = guard;
    }

    @PostMapping("/api/v1/membership-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public Receipt submit(@Valid @RequestBody MembershipForm form, HttpServletRequest http) {
        if (guard.check("membership", ClientIp.of(http), form.website())) {
            return MembershipService.receipt(References.generate("ADH"));
        }
        return service.submit(form);
    }

    @GetMapping("/api/v1/admin/membership-requests")
    public PageResponse<MembershipDto> list(@RequestParam(required = false) String q,
                                            @RequestParam(required = false) MembershipStatus status,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        return service.list(q, status, page, size);
    }

    @GetMapping("/api/v1/admin/membership-requests/{id}")
    public MembershipDto get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PatchMapping("/api/v1/admin/membership-requests/{id}")
    public MembershipDto decide(@PathVariable UUID id, @Valid @RequestBody Decision decision) {
        return service.decide(id, decision);
    }

    @DeleteMapping("/api/v1/admin/membership-requests/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
