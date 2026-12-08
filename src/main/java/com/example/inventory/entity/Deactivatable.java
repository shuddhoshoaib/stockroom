package com.example.inventory.entity;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;

/**
 * INHERITANCE + ABSTRACTION: records that are deactivated instead of deleted share this behaviour.
 * Subclasses must say how they are displayed (POLYMORPHISM via displayName()).
 */
@MappedSuperclass
public abstract class Deactivatable extends BaseEntity {
    @Column(nullable = false)
    private boolean active = true;

    public boolean isActive() { return active; }
    public void activate() { this.active = true; }
    public void deactivate() { this.active = false; }
    public void setActive(boolean active) { this.active = active; }

    public abstract String displayName();
}
