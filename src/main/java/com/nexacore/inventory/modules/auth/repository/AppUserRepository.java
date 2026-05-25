package com.nexacore.inventory.modules.auth.repository;

import com.nexacore.inventory.modules.auth.model.AppUser;
import com.nexacore.inventory.modules.auth.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByUsernameIgnoreCase(String username);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    long countByRoleAndActiveTrue(Role role);

    List<AppUser> findAllByOrderByIdAsc();

    /**
     * Makes other user changes wait until this transaction ends. Needed so that two people
     * cannot both register as the first user, or remove the last two admins at once.
     */
    @Modifying
    @Query(value = "LOCK TABLE app_users IN SHARE ROW EXCLUSIVE MODE", nativeQuery = true)
    void lockTable();
}
