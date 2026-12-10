package com.organiser.platform.service;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SitemapServiceTest {

    @Test
    void buildXml_includesLocLastmodAndOptionalFields() {
        String xml = SitemapService.buildXml("https://www.outmeets.com/", List.of(
                new SitemapService.Entry("/", null, "daily", "1.0"),
                new SitemapService.Entry("/events/42", LocalDate.of(2026, 10, 1), null, null)
        ));

        assertTrue(xml.startsWith("<?xml version=\"1.0\" encoding=\"UTF-8\"?>"));
        assertTrue(xml.contains("<loc>https://www.outmeets.com/</loc>"));
        assertTrue(xml.contains("<changefreq>daily</changefreq>"));
        assertTrue(xml.contains("<loc>https://www.outmeets.com/events/42</loc>\n    <lastmod>2026-10-01</lastmod>\n  </url>"));
        assertEquals(2, xml.split("<url>").length - 1);
        assertTrue(xml.trim().endsWith("</urlset>"));
    }

    @Test
    void buildXml_escapesXmlSpecialCharacters() {
        String xml = SitemapService.buildXml("https://example.com", List.of(
                new SitemapService.Entry("/a?b=1&c=2", null, null, null)
        ));

        assertTrue(xml.contains("<loc>https://example.com/a?b=1&amp;c=2</loc>"));
    }

    @Test
    void staticPages_coverPublicMarketingRoutes() {
        List<String> paths = SitemapService.STATIC_PAGES.stream().map(SitemapService.Entry::path).toList();
        assertEquals(List.of("/", "/london/day-hikes", "/events", "/groups", "/hiking-grade-faq", "/pace-faq"), paths);
    }
}
