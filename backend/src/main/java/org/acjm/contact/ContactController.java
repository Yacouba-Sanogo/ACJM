package org.acjm.contact;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.acjm.common.ClientIp;
import org.acjm.common.PageResponse;
import org.acjm.common.PublicFormGuard;
import org.acjm.contact.ContactService.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@Tag(name = "Contact")
public class ContactController {

    private final ContactService service;
    private final PublicFormGuard guard;

    public ContactController(ContactService service, PublicFormGuard guard) {
        this.service = service;
        this.guard = guard;
    }

    @PostMapping("/api/v1/contact-messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ContactReceipt submit(@Valid @RequestBody ContactRequest req, HttpServletRequest http) {
        if (guard.check("contact", ClientIp.of(http), req.website())) return ContactService.fakeReceipt();
        return service.submit(req);
    }

    @GetMapping("/api/v1/admin/contact-messages")
    public PageResponse<ContactMessageDto> list(@RequestParam(required = false) String q,
                                                @RequestParam(required = false) MessageStatus status,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return service.list(q, status, page, size);
    }

    @GetMapping("/api/v1/admin/contact-messages/{id}")
    public ContactMessageDto get(@PathVariable UUID id) {
        return service.get(id);
    }

    @PatchMapping("/api/v1/admin/contact-messages/{id}")
    public ContactMessageDto update(@PathVariable UUID id, @Valid @RequestBody StatusUpdate req) {
        return service.updateStatus(id, req);
    }

    @DeleteMapping("/api/v1/admin/contact-messages/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
