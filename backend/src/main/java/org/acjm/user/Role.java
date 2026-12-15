package org.acjm.user;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "roles")
public class Role {
    public static final String ADMIN = "ADMIN";
    public static final String EDITOR = "EDITOR";

    @Id
    private UUID id;
    @Column(nullable = false, unique = true)
    private String name;

    protected Role() {}

    public UUID getId() { return id; }
    public String getName() { return name; }
}
