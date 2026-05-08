"""
Ensemble Classifier — Random Forest + SVM simulation
(Rule-based approximation of a trained scikit-learn ensemble)

Each heuristic rule below corresponds to a decision-tree split that would
be learned automatically if real labelled data were available.  The
point-based system mirrors the weighted vote of an RF+SVM ensemble.
"""

PLATFORM_DISPLAY = {
    "instagram": "Instagram",
    "twitter":   "Twitter / X",
    "facebook":  "Facebook",
    "linkedin":  "LinkedIn",
    "tiktok":    "TikTok",
    "youtube":   "YouTube",
    "reddit":    "Reddit",
    "unknown":   "Social Media",
}

def _rf_vote(features: dict) -> tuple[int, list]:
    """Random Forest component (tree-based heuristics)."""
    score   = 0
    factors = []

    f   = features.get('followers',    0)
    fg  = features.get('following',    0)
    p   = features.get('posts',        0)
    age = features.get('age_days',     1)
    pic = features.get('has_pic',      True)
    bio = features.get('has_bio',      True)
    ver = features.get('verified',     False)
    al  = features.get('avg_likes',    0)
    ac  = features.get('avg_comments', 0)
    pf  = features.get('posting_freq', 0.0)
    nd  = features.get('name_digits',  0)
    tp  = features.get('tagged_photos',0)
    loc = features.get('location_set', False)
    ext = features.get('external_links',0)

    ratio = fg / f if f > 0 else fg

    # ── Follower / Following ratio ──────────────────────────────────────
    if f == 0 and fg > 50:
        score += 38
        factors.append({'type':'negative','icon':'fa-user-group',
                        'text':'Zero followers with high following count',
                        'weight': 38})
    elif ratio > 20:
        score += 32
        factors.append({'type':'negative','icon':'fa-arrow-up-right-dots',
                        'text':'Extreme following-to-follower imbalance (>20×)',
                        'weight': 32})
    elif ratio > 10:
        score += 22
        factors.append({'type':'negative','icon':'fa-arrow-up-right-dots',
                        'text':'High following-to-follower ratio (>10×)',
                        'weight': 22})
    elif ratio > 5:
        score += 10
        factors.append({'type':'neutral','icon':'fa-scale-unbalanced',
                        'text':'Slightly elevated following ratio',
                        'weight': 10})
    elif 0.3 <= ratio <= 3 and f > 50:
        score -= 5
        factors.append({'type':'positive','icon':'fa-scale-balanced',
                        'text':'Healthy follower/following balance',
                        'weight': -5})

    # ── Posting behaviour ───────────────────────────────────────────────
    if p == 0 and age > 30:
        score += 18
        factors.append({'type':'negative','icon':'fa-ghost',
                        'text':'Dormant account — no posts despite age',
                        'weight': 18})
    elif p > 80 and age < 7:
        score += 35
        factors.append({'type':'negative','icon':'fa-robot',
                        'text':'Bot-level posting rate (>80 posts in <7 days)',
                        'weight': 35})
    elif pf > 15:
        score += 28
        factors.append({'type':'negative','icon':'fa-bolt',
                        'text':'Inhuman posting frequency (>15/day)',
                        'weight': 28})
    elif pf > 5:
        score += 12
        factors.append({'type':'neutral','icon':'fa-bolt',
                        'text':'Unusually high daily posting rate',
                        'weight': 12})
    elif p > 10 and 0.1 <= pf <= 5:
        score -= 6
        factors.append({'type':'positive','icon':'fa-images',
                        'text':'Normal, sustained posting activity',
                        'weight': -6})

    # ── Profile completeness ────────────────────────────────────────────
    if not pic:
        score += 22
        factors.append({'type':'negative','icon':'fa-user-slash',
                        'text':'Missing profile picture',
                        'weight': 22})
    else:
        score -= 4
        factors.append({'type':'positive','icon':'fa-image-portrait',
                        'text':'Profile photo is present',
                        'weight': -4})

    if not bio:
        score += 14
        factors.append({'type':'negative','icon':'fa-file-slash',
                        'text':'No biography or description',
                        'weight': 14})

    # ── Account age ─────────────────────────────────────────────────────
    if age < 7:
        score += 14
        factors.append({'type':'neutral','icon':'fa-clock',
                        'text':'Very new account (< 7 days old)',
                        'weight': 14})
    elif age < 30:
        score += 7
        factors.append({'type':'neutral','icon':'fa-clock',
                        'text':'Recently created account (< 1 month)',
                        'weight': 7})
    elif age > 365:
        score -= 6
        factors.append({'type':'positive','icon':'fa-calendar-check',
                        'text':'Long-standing established account',
                        'weight': -6})

    # ── Engagement signals ──────────────────────────────────────────────
    if p > 10 and al < 2 and not ver:
        score += 20
        factors.append({'type':'negative','icon':'fa-thumbs-down',
                        'text':'Virtually no engagement on posts',
                        'weight': 20})
    elif al > 0 and f > 0 and (al / f) > 0.3:
        score -= 8
        factors.append({'type':'positive','icon':'fa-heart',
                        'text':'Strong engagement rate relative to followers',
                        'weight': -8})

    # ── Username quality ────────────────────────────────────────────────
    if nd >= 5:
        score += 15
        factors.append({'type':'negative','icon':'fa-hashtag',
                        'text':'Username contains many consecutive digits',
                        'weight': 15})
    elif nd >= 3:
        score += 7
        factors.append({'type':'neutral','icon':'fa-hashtag',
                        'text':'Username has an unusual digit pattern',
                        'weight': 7})

    # ── Social proof ─────────────────────────────────────────────────────
    if ver:
        score -= 18
        factors.append({'type':'positive','icon':'fa-badge-check',
                        'text':'Verified account badge',
                        'weight': -18})

    if tp > 20:
        score -= 6
        factors.append({'type':'positive','icon':'fa-tags',
                        'text':'Frequently tagged by others',
                        'weight': -6})
    elif tp == 0 and f > 100:
        score += 8
        factors.append({'type':'neutral','icon':'fa-tags',
                        'text':'No tagging activity despite follower base',
                        'weight': 8})

    return score, factors


def _svm_vote(features: dict) -> int:
    """
    SVM component: linear-kernel hyperplane approximation.
    Produces a ±correction on the RF score.
    """
    f   = features.get('followers',    0)
    fg  = features.get('following',    0)
    p   = features.get('posts',        0)
    age = features.get('age_days',     1)
    pic = features.get('has_pic',      True)
    bio = features.get('has_bio',      True)
    pf  = features.get('posting_freq', 0.0)
    al  = features.get('avg_likes',    0)

    # Normalised feature dot-product with SVM weight vector
    w_ratio = (fg / (f + 1)) * 2.5
    w_age   = max(0, (60 - age) / 60) * 15
    w_post  = min(pf / 5.0, 1.0) * 10
    w_like  = max(0, (5 - al) / 5) * 8
    w_pic   = 0 if pic else 12
    w_bio   = 0 if bio else 8

    raw = w_ratio + w_age + w_post + w_like + w_pic + w_bio
    return int(min(raw, 30))   # SVM correction capped at ±30


class EnsembleClassifier:
    @staticmethod
    def predict(features: dict) -> dict:
        rf_score, factors = _rf_vote(features)
        svm_correction    = _svm_vote(features)

        # Weighted ensemble: 60 % RF + 40 % SVM
        raw = int(rf_score * 0.60 + svm_correction * 0.40)

        # Clamp to [2, 98]
        final_score = max(2, min(98, raw))

        # Sort factors by absolute weight (most impactful first)
        factors.sort(key=lambda x: abs(x.get('weight', 0)), reverse=True)

        # Confidence based on number of signals
        confidence = min(95, 50 + len(factors) * 5)

        platform  = features.get('platform', 'unknown')
        username  = features.get('username', 'unknown')

        return {
            "score":      final_score,
            "confidence": confidence,
            "factors":    factors[:6],      # top-6 for display
            "all_factors": factors,
            "platform":   platform,
            "platform_display": PLATFORM_DISPLAY.get(platform, "Social Media"),
            "username":   username,
            "rf_score":   rf_score,
            "svm_score":  svm_correction,
            "features":   {
                "followers":     features.get('followers', 0),
                "following":     features.get('following', 0),
                "posts":         features.get('posts', 0),
                "age_days":      features.get('age_days', 0),
                "avg_likes":     features.get('avg_likes', 0),
                "avg_comments":  features.get('avg_comments', 0),
                "posting_freq":  features.get('posting_freq', 0),
                "verified":      features.get('verified', False),
                "has_pic":       features.get('has_pic', False),
                "has_bio":       features.get('has_bio', False),
            }
        }
