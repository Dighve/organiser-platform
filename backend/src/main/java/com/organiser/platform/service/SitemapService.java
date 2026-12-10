package com.organiser.platform.service;

import com.organiser.platform.repository.EventRepository;
import com.organiser.platform.repository.GroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds sitemap.xml from the static marketing pages plus every public event and group.
 */
@Service
@RequiredArgsConstructor
public class SitemapService {

    // Static, indexable pages (keep in sync with frontend routes and robots.txt)
    static final List<Entry> STATIC_PAGES = List.of(
            new Entry("/", null, "daily", "1.0"),
            new Entry("/london/day-hikes", null, "weekly", "0.9"),
            new Entry("/events", null, "hourly", "0.9"),
            new Entry("/groups", null, "daily", "0.8"),
            new Entry("/hiking-grade-faq", null, "monthly", "0.6"),
            new Entry("/pace-faq", null, "monthly", "0.6")
    );

    private final EventRepository eventRepository;
    private final GroupRepository groupRepository;

    @Value("${app.frontend-url:https://www.outmeets.com}")
    private String frontendUrl;

    public record Entry(String path, LocalDate lastModified, String changeFrequency, String priority) {}

    @Transactional(readOnly = true)
    public String generateSitemap() {
        List<Entry> entries = new ArrayList<>(STATIC_PAGES);
        for (Object[] row : groupRepository.findSitemapEntries()) {
            entries.add(new Entry("/groups/" + row[0], toDate(row[1]), "weekly", "0.7"));
        }
        for (Object[] row : eventRepository.findSitemapEntries()) {
            entries.add(new Entry("/events/" + row[0], toDate(row[1]), "daily", "0.8"));
        }
        return buildXml(frontendUrl, entries);
    }

    static String buildXml(String baseUrl, List<Entry> entries) {
        String base = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        StringBuilder xml = new StringBuilder()
                .append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
                .append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        for (Entry entry : entries) {
            xml.append("  <url>\n")
               .append("    <loc>").append(escape(base + entry.path())).append("</loc>\n");
            if (entry.lastModified() != null) {
                xml.append("    <lastmod>").append(entry.lastModified()).append("</lastmod>\n");
            }
            if (entry.changeFrequency() != null) {
                xml.append("    <changefreq>").append(entry.changeFrequency()).append("</changefreq>\n");
            }
            if (entry.priority() != null) {
                xml.append("    <priority>").append(entry.priority()).append("</priority>\n");
            }
            xml.append("  </url>\n");
        }
        return xml.append("</urlset>\n").toString();
    }

    private static LocalDate toDate(Object value) {
        return value instanceof LocalDateTime dateTime ? dateTime.toLocalDate() : null;
    }

    private static String escape(String value) {
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
