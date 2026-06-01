package com.trainify.lms.security;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Aspect
@Component
public class TenantAspect {

    @PersistenceContext
    private EntityManager entityManager;

    @Before("execution(* com.trainify.lms.repositories.*.*(..))")
    public void setTenantId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails) {
            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            UUID tenantId = userDetails.getTenantId();
            
            // As repositories are executed within transactions (Spring Data implicitly adds @Transactional),
            // this SET LOCAL will be applied to the current transaction.
            entityManager.createNativeQuery("SET LOCAL app.current_tenant_id = :tenantId")
                    .setParameter("tenantId", tenantId.toString())
                    .executeUpdate();
        }
    }
}
