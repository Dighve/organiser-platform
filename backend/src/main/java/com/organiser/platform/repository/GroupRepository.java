package com.organiser.platform.repository;

import com.organiser.platform.model.Group;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GroupRepository extends JpaRepository<Group, Long> {
    
    List<Group> findByActiveTrue();
    
    List<Group> findByActivityId(Long activityId);
    
    List<Group> findByPrimaryOrganiserId(Long organiserId);
    
    List<Group> findByIsPublicTrueAndActiveTrue();
    
    // Admin dashboard queries
    Long countByPrimaryOrganiserId(Long organiserId);

    boolean existsByCoOrganisers_Id(Long organiserId);

    // Sitemap: id + last-modified of every public, active group
    @Query("SELECT g.id, g.updatedAt FROM Group g WHERE g.isPublic = true AND g.active = true ORDER BY g.id")
    List<Object[]> findSitemapEntries();
}
