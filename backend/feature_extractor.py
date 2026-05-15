"""
feature_extractor.py
────────────────────────────────────────────────────────────────────────────────
Extracts 30+ hand-crafted features from any URL.
These are fed into the Random Forest model for phishing detection.
"""

import re
import math
import urllib.parse
from collections import Counter
import tldextract

# ── Phishing keyword banks ─────────────────────────────────────────────────
PHISHING_KEYWORDS = [
    "secure", "account", "update", "login", "signin", "verify", "banking",
    "confirm", "password", "credential", "paypal", "ebay", "amazon",
    "apple", "google", "microsoft", "netflix", "instagram", "facebook",
    "webscr", "cmd", "dispatch", "click", "validate", "suspend",
    "urgent", "alert", "unusual", "activity", "limited", "access",
    "free", "winner", "prize", "lucky", "gift", "bonus",
]

BRAND_NAMES = [
    "paypal", "amazon", "google", "apple", "microsoft", "netflix",
    "facebook", "instagram", "twitter", "linkedin", "dropbox",
    "chase", "wellsfargo", "bankofamerica", "citibank", "hsbc",
    "ebay", "shopify", "wordpress", "adobe", "yahoo", "outlook",
]

URL_SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "short.link",
    "cutt.ly", "rebrand.ly", "is.gd", "buff.ly", "adf.ly", "tiny.cc",
    "lnkd.in", "rb.gy", "shorturl.at", "clck.ru", "chilp.it",
]

SUSPICIOUS_TLDS = [
    ".tk", ".ml", ".ga", ".cf", ".gq", ".xyz", ".top", ".club",
    ".win", ".loan", ".online", ".site", ".info", ".biz", ".ws",
    ".cc", ".su", ".pw", ".buzz", ".rest", ".click",
]

# ── IP regex ───────────────────────────────────────────────────────────────
IP_PATTERN = re.compile(
    r"^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$"
)


def _entropy(s: str) -> float:
    """Shannon entropy of a string — high entropy → suspicious."""
    if not s:
        return 0.0
    freq = Counter(s)
    length = len(s)
    return -sum((c / length) * math.log2(c / length) for c in freq.values())


def extract_features(url: str) -> dict:
    """
    Returns a flat dict of 30+ numeric features for a given URL.
    """
    # ── Normalise ──────────────────────────────────────────────────────────
    raw_url = url.strip()
    if not raw_url.startswith(("http://", "https://")):
        raw_url = "http://" + raw_url

    try:
        parsed = urllib.parse.urlparse(raw_url)
    except Exception:
        parsed = urllib.parse.urlparse("http://invalid.com")

    extracted = tldextract.extract(raw_url)
    domain     = extracted.domain
    suffix     = extracted.suffix
    subdomain  = extracted.subdomain
    full_url   = raw_url

    netloc  = parsed.netloc or ""
    path    = parsed.path   or ""
    query   = parsed.query  or ""
    scheme  = parsed.scheme or ""

    # ── Basic counts ───────────────────────────────────────────────────────
    url_len           = len(full_url)
    domain_len        = len(netloc)
    num_dots          = full_url.count(".")
    num_hyphens       = full_url.count("-")
    num_underscores   = full_url.count("_")
    num_slashes       = full_url.count("/")
    num_question      = full_url.count("?")
    num_equal         = full_url.count("=")
    num_at            = full_url.count("@")
    num_ampersand     = full_url.count("&")
    num_percent       = full_url.count("%")
    num_digits        = sum(c.isdigit() for c in full_url)
    digit_ratio       = num_digits / max(url_len, 1)
    letter_ratio      = sum(c.isalpha() for c in full_url) / max(url_len, 1)
    path_length       = len(path)
    query_length      = len(query)

    # ── Domain-level signals ───────────────────────────────────────────────
    is_https          = int(scheme == "https")
    has_ip_in_host    = int(bool(IP_PATTERN.match(netloc.split(":")[0])))
    num_subdomains    = len(subdomain.split(".")) if subdomain else 0
    has_prefix_suffix = int("-" in domain)
    suspicious_tld    = int(any(("." + suffix).endswith(t) for t in SUSPICIOUS_TLDS))

    # ── Shortener ─────────────────────────────────────────────────────────
    is_shortener      = int(any(s in full_url for s in URL_SHORTENERS))

    # ── Phishing keywords ─────────────────────────────────────────────────
    url_lower         = full_url.lower()
    phish_kw_count    = sum(kw in url_lower for kw in PHISHING_KEYWORDS)
    brand_in_sub      = int(any(b in subdomain.lower() for b in BRAND_NAMES))
    brand_in_path     = int(any(b in path.lower()      for b in BRAND_NAMES))

    # ── Entropy ───────────────────────────────────────────────────────────
    url_entropy       = _entropy(full_url)
    domain_entropy    = _entropy(domain)

    # ── Structural red-flags ───────────────────────────────────────────────
    double_slash_path = int("//" in path)
    port_in_url       = int(bool(parsed.port))
    has_encoded_chars = int("%" in full_url)
    has_obfuscation   = int("0x" in url_lower or "%" in full_url)
    excessive_dots    = int(num_dots > 5)
    long_url          = int(url_len > 75)
    very_long_url     = int(url_len > 150)

    # ── Aggregate heuristic score (0-10) ──────────────────────────────────
    heuristic_score = sum([
        int(url_len > 75),
        int(num_dots > 4),
        int(num_hyphens > 2),
        int(has_ip_in_host),
        int(num_at > 0),
        int(suspicious_tld),
        int(is_shortener),
        int(brand_in_sub),
        int(phish_kw_count > 2),
        int(not is_https),
    ])

    return {
        # lengths
        "url_length":           url_len,
        "domain_length":        domain_len,
        "path_length":          path_length,
        "query_length":         query_length,
        # counts
        "num_dots":             num_dots,
        "num_hyphens":          num_hyphens,
        "num_underscores":      num_underscores,
        "num_slashes":          num_slashes,
        "num_question":         num_question,
        "num_equal":            num_equal,
        "num_at":               num_at,
        "num_ampersand":        num_ampersand,
        "num_percent":          num_percent,
        "num_digits":           num_digits,
        # ratios
        "digit_ratio":          round(digit_ratio, 4),
        "letter_ratio":         round(letter_ratio, 4),
        # domain signals
        "is_https":             is_https,
        "has_ip_in_host":       has_ip_in_host,
        "num_subdomains":       num_subdomains,
        "has_prefix_suffix":    has_prefix_suffix,
        "suspicious_tld":       suspicious_tld,
        "is_shortener":         is_shortener,
        # keyword signals
        "phish_kw_count":       phish_kw_count,
        "brand_in_sub":         brand_in_sub,
        "brand_in_path":        brand_in_path,
        # entropy
        "url_entropy":          round(url_entropy, 4),
        "domain_entropy":       round(domain_entropy, 4),
        # structural
        "double_slash_path":    double_slash_path,
        "port_in_url":          port_in_url,
        "has_encoded_chars":    has_encoded_chars,
        "has_obfuscation":      has_obfuscation,
        "excessive_dots":       excessive_dots,
        "long_url":             long_url,
        "very_long_url":        very_long_url,
        "heuristic_score":      heuristic_score,
    }


FEATURE_DESCRIPTIONS = {
    "url_length":        "Total URL character length",
    "domain_length":     "Domain portion length",
    "path_length":       "URL path length",
    "query_length":      "Query string length",
    "num_dots":          "Number of dots (excessive → suspicious)",
    "num_hyphens":       "Number of hyphens in URL",
    "num_underscores":   "Number of underscores",
    "num_slashes":       "Number of forward slashes",
    "num_question":      "Question marks count",
    "num_equal":         "Equal signs (query params)",
    "num_at":            "@ symbol (hides true domain)",
    "num_ampersand":     "Ampersands in URL",
    "num_percent":       "Percent-encoded characters",
    "num_digits":        "Total digit count",
    "digit_ratio":       "Ratio of digits to total chars",
    "letter_ratio":      "Ratio of letters to total chars",
    "is_https":          "Uses HTTPS (secure = 1)",
    "has_ip_in_host":    "IP address instead of domain name",
    "num_subdomains":    "Subdomain depth",
    "has_prefix_suffix": "Hyphen in domain (e.g. paypal-login.com)",
    "suspicious_tld":    "Known suspicious top-level domain",
    "is_shortener":      "URL shortening service detected",
    "phish_kw_count":    "Phishing keyword hits",
    "brand_in_sub":      "Brand name in subdomain",
    "brand_in_path":     "Brand name in URL path",
    "url_entropy":       "Shannon entropy (randomness)",
    "domain_entropy":    "Domain name entropy",
    "double_slash_path": "Double slash in path",
    "port_in_url":       "Non-standard port specified",
    "has_encoded_chars": "URL-encoded characters present",
    "has_obfuscation":   "Hex / encoding obfuscation",
    "excessive_dots":    "More than 5 dots",
    "long_url":          "URL length > 75",
    "very_long_url":     "URL length > 150",
    "heuristic_score":   "Composite red-flag score (0-10)",
}