from typing import Optional
import nh3

# Safe tags and attributes for product rich text description
ALLOWED_TAGS = {
    "p", "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "em", "b", "i", "u", "s",
    "ul", "ol", "li", "br", "hr", "blockquote",
    "table", "thead", "tbody", "tr", "th", "td",
    "a", "span"
}

ALLOWED_ATTRIBUTES = {
    "a": {"href", "title", "target"},
    "*": {"class"}
}


def sanitize_html(html_content: Optional[str]) -> Optional[str]:
    """
    Sanitize rich-text HTML string using nh3 (ammonia engine).
    Strips script, iframe, object, embed, and dangerous on* event attributes.
    Returns cleaned HTML string, or None if input is None.
    """
    if not html_content:
        return html_content

    return nh3.clean(
        html_content,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        link_rel="noopener noreferrer"
    )
