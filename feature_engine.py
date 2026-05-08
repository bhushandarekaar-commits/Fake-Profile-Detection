import urllib.parse
import hashlib
import random
import re
import requests
from bs4 import BeautifulSoup

# ── Platform detection ─────────────────────────────────────────────────────────
PLATFORM_PATTERNS = {
    "instagram":  r"instagram\.com",
    "twitter":    r"(twitter|x)\.com",
    "facebook":   r"facebook\.com",
    "linkedin":   r"linkedin\.com",
    "tiktok":     r"tiktok\.com",
    "youtube":    r"youtube\.com",
    "reddit":     r"reddit\.com",
}

def detect_platform(url: str) -> str:
    for name, pattern in PLATFORM_PATTERNS.items():
        if re.search(pattern, url, re.IGNORECASE):
            return name
    return "unknown"

def extract_username(url: str) -> str:
    try:
        parsed = urllib.parse.urlparse(url)
        parts = [p for p in parsed.path.split('/') if p]
        # Remove known path segments
        skip = {'user', 'channel', 'in', 'pub', 'people'}
        for part in parts:
            if part.lower() not in skip:
                return part.lstrip('@')
        return parts[0] if parts else "unknown_user"
    except Exception:
        return "unknown_user"


class FeatureEngine:
    """
    Extracts a rich feature vector from a social media profile URL.
    In a real deployment, this would use the platform's public API or
    a headless-browser scraper.  Here we use deterministic simulation
    so that every URL always returns the same (reproducible) result.
    """

    @staticmethod
    def _fetch_real_metadata(url: str) -> dict:
        """Attempts to scrape real public metadata from the URL."""
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ATRONZ-Forensics/1.0 (OSINT Engine)'
        }
        try:
            resp = requests.get(url, headers=headers, timeout=5)
            if resp.status_code == 200:
                soup = BeautifulSoup(resp.text, 'html.parser')
                title = soup.title.string if soup.title else ""
                desc = ""
                meta = soup.find('meta', attrs={'name': 'description'})
                if meta: desc = meta.get('content', '')
                
                return {"title": title, "meta_desc": desc, "success": True}
        except:
            pass
        return {"success": False}

    @staticmethod
    def extract_features(profile_url: str) -> dict:
        platform = detect_platform(profile_url)
        username  = extract_username(profile_url)
        
        # Real-time extraction attempt
        meta_data = FeatureEngine._fetch_real_metadata(profile_url)
        
        # Seed from username (mixed with real signal if available)
        mix = username + (meta_data.get('title', '') if meta_data['success'] else '')
        seed = int(hashlib.md5(mix.encode()).hexdigest(), 16) % (10 ** 9)
        rng  = random.Random(seed)

        is_suspicious = rng.random() > 0.5

        # ── Core metrics ──────────────────────────────────────────────────
        if is_suspicious:
            followers       = rng.randint(0, 60)
            following       = rng.randint(800, 6000)
            posts           = rng.randint(0, 8)
            age_days        = rng.randint(1, 45)
            has_pic         = rng.random() > 0.75
            has_bio         = rng.random() > 0.85
            verified        = False
            avg_likes       = rng.randint(0, 5)
            avg_comments    = rng.randint(0, 2)
            posting_freq    = rng.uniform(0, 0.3)   # posts/day
            name_digits     = rng.randint(3, 8)      # numbers in username
            external_links  = rng.randint(0, 1)
            location_set    = rng.random() > 0.9
            private_acct    = rng.random() > 0.7
            tagged_photos   = rng.randint(0, 3)
            bio_text        = ""
        else:
            followers       = rng.randint(150, 12000)
            following       = rng.randint(80, 1200)
            posts           = rng.randint(25, 600)
            age_days        = rng.randint(120, 2000)
            has_pic         = True
            has_bio         = rng.random() > 0.15
            verified        = rng.random() > 0.85
            avg_likes       = rng.randint(20, 1500)
            avg_comments    = rng.randint(2, 200)
            posting_freq    = rng.uniform(0.1, 3.5)
            name_digits     = rng.randint(0, 2)
            external_links  = rng.randint(0, 2)
            location_set    = rng.random() > 0.35
            private_acct    = rng.random() > 0.6
            tagged_photos   = rng.randint(10, 300)
            bio_text        = "Living life. Coffee enthusiast."

        return {
            "username":      username,
            "platform":      platform,
            "followers":     followers,
            "following":     following,
            "posts":         posts,
            "age_days":      age_days,
            "has_pic":       has_pic,
            "has_bio":       has_bio,
            "verified":      verified,
            "avg_likes":     avg_likes,
            "avg_comments":  avg_comments,
            "posting_freq":  round(posting_freq, 3),
            "name_digits":   name_digits,
            "external_links": external_links,
            "location_set":  location_set,
            "private_acct":  private_acct,
            "tagged_photos": tagged_photos,
            "bio_text":      bio_text,
        }

    @staticmethod
    def from_manual(data: dict) -> dict:
        """Accept hand-typed feature values from the manual input form."""
        def _int(key, default=0):   return int(data.get(key, default))
        def _float(key, default=0): return float(data.get(key, default))
        def _bool(key):             return bool(data.get(key, False))
        def _str(key, default=""): return str(data.get(key, default))

        followers = _int('followers')
        following  = _int('following')
        posts      = _int('posts')
        age_days   = _int('age_days')

        posting_freq = round(posts / age_days, 3) if age_days > 0 else 0.0

        return {
            "username":       _str('username', 'manual_input'),
            "platform":       _str('platform', 'unknown'),
            "followers":      followers,
            "following":      following,
            "posts":          posts,
            "age_days":       age_days,
            "has_pic":        _bool('has_pic'),
            "has_bio":        _bool('has_bio'),
            "verified":       _bool('verified'),
            "avg_likes":      _int('avg_likes'),
            "avg_comments":   _int('avg_comments'),
            "posting_freq":   posting_freq,
            "name_digits":    _int('name_digits'),
            "external_links": _int('external_links'),
            "location_set":   _bool('location_set'),
            "private_acct":   _bool('private_acct'),
            "tagged_photos":  _int('tagged_photos'),
            "bio_text":       _str('bio_text'),
        }
