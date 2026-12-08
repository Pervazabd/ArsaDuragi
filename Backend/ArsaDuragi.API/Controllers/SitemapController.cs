using System.Globalization;
using System.Security;
using System.Text;
using ArsaDuragi.Application.Interfaces.Repositories;
using Microsoft.AspNetCore.Mvc;

namespace ArsaDuragi.API.Controllers;

/// <summary>
/// sitemap.xml for search engines: the public pages plus every Active listing.
/// Links point at the website (Site:PublicUrl, else the first Cors:AllowedOrigins entry), not at the API.
/// In production the web server must forward /sitemap.xml to the API (see Frontend/deploy/nginx.conf).
/// </summary>
[ApiController]
public class SitemapController : ControllerBase
{
    private static readonly string[] StaticPages = { "/", "/properties", "/about", "/contact", "/privacy" };

    private readonly IPropertyAdRepository _properties;
    private readonly IConfiguration _configuration;

    public SitemapController(IPropertyAdRepository properties, IConfiguration configuration)
    {
        _properties = properties;
        _configuration = configuration;
    }

    [HttpGet("/sitemap.xml")]
    [ResponseCache(Duration = 3600)]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var site = new[]
            {
                _configuration["Site:PublicUrl"],
                _configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()?.FirstOrDefault(),
                $"{Request.Scheme}://{Request.Host}"
            }
            .First(url => !string.IsNullOrWhiteSpace(url))!
            .TrimEnd('/');

        var xml = new StringBuilder();
        xml.AppendLine("""<?xml version="1.0" encoding="UTF-8"?>""");
        xml.AppendLine("""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">""");

        foreach (var page in StaticPages)
            xml.AppendLine($"  <url><loc>{SecurityElement.Escape(site + page)}</loc></url>");

        foreach (var (slug, changed) in await _properties.GetActiveSitemapEntriesAsync(ct))
        {
            var loc = SecurityElement.Escape($"{site}/properties/{Uri.EscapeDataString(slug)}");
            var lastmod = changed.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            xml.AppendLine($"  <url><loc>{loc}</loc><lastmod>{lastmod}</lastmod></url>");
        }

        xml.AppendLine("</urlset>");
        return Content(xml.ToString(), "application/xml", Encoding.UTF8);
    }
}
