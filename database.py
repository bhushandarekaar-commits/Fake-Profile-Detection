"""
SQLite database layer — zero-setup, file-based, free forever.
"""
import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), 'fake_profiles.db')


def _get_conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with _get_conn() as conn:
        conn.execute('''
            CREATE TABLE IF NOT EXISTS predictions (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                cache_key   TEXT    UNIQUE NOT NULL,
                score       INTEGER NOT NULL,
                factors     TEXT    NOT NULL,
                platform    TEXT    DEFAULT "unknown",
                username    TEXT    DEFAULT "unknown",
                features    TEXT    DEFAULT "{}",
                created_at  TEXT    DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()


class Database:

    @staticmethod
    def store_result(cache_key: str, score: int, factors: list,
                     platform: str = "unknown", username: str = "unknown",
                     features: dict = None):
        try:
            with _get_conn() as conn:
                conn.execute('''
                    INSERT INTO predictions (cache_key, score, factors, platform, username, features)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(cache_key) DO UPDATE SET
                        score      = excluded.score,
                        factors    = excluded.factors,
                        platform   = excluded.platform,
                        username   = excluded.username,
                        features   = excluded.features,
                        created_at = datetime("now")
                ''', (cache_key, score,
                      json.dumps(factors),
                      platform, username,
                      json.dumps(features or {})))
                conn.commit()
        except Exception as e:
            print(f"[DB] store_result error: {e}")

    @staticmethod
    def fetch_result(cache_key: str):
        try:
            with _get_conn() as conn:
                row = conn.execute(
                    'SELECT * FROM predictions WHERE cache_key = ?', (cache_key,)
                ).fetchone()
            if row:
                return {
                    "id":         row["id"],
                    "score":      row["score"],
                    "factors":    json.loads(row["factors"]),
                    "platform":   row["platform"],
                    "username":   row["username"],
                    "features":   json.loads(row["features"]),
                    "created_at": row["created_at"],
                }
        except Exception as e:
            print(f"[DB] fetch_result error: {e}")
        return None

    @staticmethod
    def get_history(limit: int = 20):
        try:
            with _get_conn() as conn:
                rows = conn.execute(
                    '''SELECT id, cache_key, score, platform, username, created_at
                       FROM predictions ORDER BY created_at DESC LIMIT ?''',
                    (limit,)
                ).fetchall()
            return [dict(r) for r in rows]
        except Exception as e:
            print(f"[DB] get_history error: {e}")
            return []

    @staticmethod
    def get_stats():
        try:
            with _get_conn() as conn:
                total = conn.execute('SELECT COUNT(*) as c FROM predictions').fetchone()["c"]
                fake  = conn.execute('SELECT COUNT(*) as c FROM predictions WHERE score >= 70').fetchone()["c"]
                susp  = conn.execute('SELECT COUNT(*) as c FROM predictions WHERE score >= 40 AND score < 70').fetchone()["c"]
                legit = conn.execute('SELECT COUNT(*) as c FROM predictions WHERE score < 40').fetchone()["c"]
                avg   = conn.execute('SELECT AVG(score) as a FROM predictions').fetchone()["a"] or 0

                plat_rows = conn.execute(
                    '''SELECT platform, COUNT(*) as cnt FROM predictions
                       GROUP BY platform ORDER BY cnt DESC LIMIT 6'''
                ).fetchall()

                trend_rows = conn.execute(
                    '''SELECT date(created_at) as day, AVG(score) as avg_score, COUNT(*) as cnt
                       FROM predictions GROUP BY day ORDER BY day DESC LIMIT 14'''
                ).fetchall()

            return {
                "total": total, "fake": fake, "suspicious": susp,
                "legitimate": legit, "avg_score": round(avg, 1),
                "platforms": [dict(r) for r in plat_rows],
                "trend": [dict(r) for r in reversed(trend_rows)],
            }
        except Exception as e:
            print(f"[DB] get_stats error: {e}")
            return {"total": 0, "fake": 0, "suspicious": 0, "legitimate": 0,
                    "avg_score": 0, "platforms": [], "trend": []}

    @staticmethod
    def delete_result(row_id: int):
        try:
            with _get_conn() as conn:
                conn.execute('DELETE FROM predictions WHERE id = ?', (row_id,))
                conn.commit()
        except Exception as e:
            print(f"[DB] delete_result error: {e}")


# Auto-initialise on import
init_db()
