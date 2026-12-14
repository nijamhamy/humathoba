export default async (request, context) => {
    const url = new URL(request.url);
    const userAgent = request.headers.get('user-agent') || '';

    // Intercept only social/search bot crawlers; serve the SPA to regular users
    const isBot = /facebookexternalhit|WhatsApp|Twitterbot|LinkedInBot|Slackbot|TelegramBot|Discordbot|Pinterest|Googlebot/i.test(userAgent);
    if (!isBot) {
        return context.next();
    }

    const match = url.pathname.match(/^\/blog\/([^/]+)/);
    if (!match) {
        return context.next();
    }
    const id = decodeURIComponent(match[1]);

    const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('VITE_SUPABASE_ANON_KEY');
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        return context.next();
    }

    let post = null;
    try {
        const res = await fetch(
            `${SUPABASE_URL}/rest/v1/blog_posts?id=eq.${encodeURIComponent(id)}&status=eq.published&select=id,title,content,images,featured_image_url`,
            {
                headers: {
                    apikey: SUPABASE_ANON_KEY,
                    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
                },
            }
        );
        if (!res.ok) return context.next();
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
            post = rows[0];
        }
    } catch {
        return context.next();
    }

    if (!post) {
        return context.next();
    }

    const images = Array.isArray(post.images) && post.images.length > 0
        ? post.images
        : post.featured_image_url
            ? [post.featured_image_url]
            : [];

    // Social scrapers reject data: base64 URLs; only emit http(s) URLs
    const rawCover = images.find((img) => typeof img === 'string' && /^https?:\/\//i.test(img)) || '';
    const coverImage = escapeHtml(rawCover);
    const description = String(post.content || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 160);
    const title = escapeHtml(post.title || 'Majlisul Hamiyyeen News');
    const desc = escapeHtml(description);
    const pageUrl = escapeHtml(url.href);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title} | Majlisul Hamiyyeen</title>
  <meta name="description" content="${desc}" />

  <meta property="og:type" content="article" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:url" content="${pageUrl}" />
  <meta property="og:site_name" content="Majlisul Hamiyyeen" />
  ${coverImage ? `<meta property="og:image" content="${coverImage}" />` : ''}

  <meta name="twitter:card" content="${coverImage ? 'summary_large_image' : 'summary'}" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${desc}" />
  ${coverImage ? `<meta name="twitter:image" content="${coverImage}" />` : ''}
</head>
<body>
  <article>
    <h1>${title}</h1>
    <p>${desc}</p>
    <p><a href="${pageUrl}">Read full article on Majlisul Hamiyyeen</a></p>
  </article>
</body>
</html>`;

    return new Response(html, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
    });
};

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export const config = { path: '/blog/*' };
