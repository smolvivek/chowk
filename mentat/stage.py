"""The X-like platform. This is OASIS (Apache-2.0), driven directly.

We call the OASIS Platform for accounts, follows, posts, reposts, quotes, replies,
likes and its random recommender. We do not use its built-in agents, so any chat
model (or none, in demo mode) can decide what each account does.
"""
import logging
import os
from pathlib import Path

# OASIS ships without these; with thousands of accounts every lookup needs them.
INDEXES = (
    "follow(follower_id, followee_id)", "post(user_id)", "post(original_post_id, user_id)",
    '"like"(post_id, user_id)', "comment(post_id, comment_id)",
)
REPLY_POOL = 40          # how far back in a thread a reader can see
_ORIGINAL = "(original_post_id IS NULL OR quote_content IS NOT NULL)"


class StageError(RuntimeError):
    pass


class Stage:
    def __init__(self, db_path):
        # OASIS writes a ./log folder in the working directory when imported.
        from oasis.social_platform.platform import Platform

        logging.getLogger("social.twitter").setLevel(logging.WARNING)
        db_path = os.path.abspath(db_path)
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        if os.path.exists(db_path):
            raise StageError(f"{db_path} already exists")
        self.platform = Platform(db_path, recsys_type="random", refresh_rec_post_count=3,
                                 max_rec_post_len=10, following_post_count=4)
        for n, columns in enumerate(INDEXES):
            self.platform.db.execute(f"CREATE INDEX mentat_{n} ON {columns}")
        # OASIS 0.2.6 crashes in refresh() when a quote post is formatted first
        # (num_reports is never set). We only need the post ids it selects and read
        # the content ourselves, so the formatter is replaced on this instance.
        self.platform.pl_utils._add_comments_to_posts = \
            lambda rows: [{"post_id": row[0]} for row in rows]
        self._open = True

    async def close(self):
        if self._open:
            self._open = False
            self.platform.db.commit()
            self.platform.db_cursor.close()
            self.platform.db.close()

    @staticmethod
    async def _checked(call):
        result = await call
        if not result.get("success"):
            raise StageError(str(result.get("error") or result.get("message") or "platform refused"))
        return result

    async def sign_up(self, agent_id, handle, bio):
        await self._checked(self.platform.sign_up(agent_id, (handle, handle, bio)))

    def follow_many(self, edges):
        """Lay down the starting follow graph in one go (the same rows OASIS writes)."""
        edges = sorted({(a, b) for a, b in edges if a != b})
        db = self.platform.db
        db.executemany("INSERT INTO follow (follower_id, followee_id, created_at) VALUES (?, ?, 0)", edges)
        followings, followers = {}, {}
        for a, b in edges:
            followings[a] = followings.get(a, 0) + 1
            followers[b] = followers.get(b, 0) + 1
        db.executemany("UPDATE user SET num_followings = ? WHERE user_id = ?",
                       [(n, a) for a, n in followings.items()])
        db.executemany("UPDATE user SET num_followers = ? WHERE user_id = ?",
                       [(n, b) for b, n in followers.items()])
        db.commit()

    async def post(self, agent_id, text):
        return (await self._checked(self.platform.create_post(agent_id, text)))["post_id"]

    async def reply(self, agent_id, post_id, text):
        return (await self._checked(self.platform.create_comment(agent_id, (post_id, text))))["comment_id"]

    async def like(self, agent_id, post_id):
        await self._checked(self.platform.like_post(agent_id, post_id))

    async def repost(self, agent_id, post_id):
        return (await self._checked(self.platform.repost(agent_id, post_id)))["post_id"]

    async def quote(self, agent_id, post_id, text):
        return (await self._checked(self.platform.quote_post(agent_id, (post_id, text))))["post_id"]

    async def update_recommendations(self):
        await self.platform.update_rec_table()

    async def feed_ids(self, agent_id):
        """Post ids OASIS shows this account now. Reposts point at what was reposted."""
        result = await self.platform.refresh(agent_id)
        if not result.get("success"):
            if "No posts" in str(result.get("message", "")):
                return []
            raise StageError(str(result.get("error") or result.get("message")))
        return [item["post_id"] for item in result["posts"]]

    def tick(self):
        self.platform.sandbox_clock.time_step += 1

    # Reading uses the platform's own connection; everything runs on one thread.
    def _all(self, sql, args=()):
        return self.platform.db.execute(sql, args).fetchall()

    def read_post(self, post_id, replies=REPLY_POOL):
        """A post with its newest replies (all of them when replies is None)."""
        rows = self._all(
            "SELECT post_id, user_id, original_post_id, content, quote_content, num_likes, "
            "num_shares FROM post WHERE post_id = ?", (post_id,))
        if not rows:
            return None
        post_id, author, original, content, quote, likes, shares = rows[0]
        if original is not None and quote is None:  # a plain repost
            return self.read_post(original, replies)
        select = "SELECT comment_id, user_id, content FROM comment WHERE post_id = ?"
        found = self._all(f"{select} ORDER BY comment_id DESC LIMIT ?",
                          (post_id, -1 if replies is None else replies))
        total = self._all("SELECT COUNT(*) FROM comment WHERE post_id = ?", (post_id,))[0][0]
        if len(found) < total:               # keep the brand's last answer in view
            brand = self._all(f"{select} AND user_id = 0 ORDER BY comment_id DESC LIMIT 1", (post_id,))
            found += [r for r in brand if r not in found]
        return {
            "id": post_id, "author": author, "quoted_id": original,
            "text": quote if original is not None else content,
            "quoted_text": content if original is not None else None,
            "likes": likes, "shares": shares, "reply_count": total,
            "replies": [{"id": r[0], "author": r[1], "text": r[2]} for r in sorted(found)],
        }

    def repliers(self, post_id):
        return [r[0] for r in self._all("SELECT DISTINCT user_id FROM comment WHERE post_id = ?", (post_id,))]

    def top_ids(self, limit):
        return [r[0] for r in self._all(
            f"SELECT post_id FROM post p WHERE {_ORIGINAL} AND num_likes + num_shares + "
            "(SELECT COUNT(*) FROM comment c WHERE c.post_id = p.post_id) > 0 "
            "ORDER BY num_likes + num_shares + (SELECT COUNT(*) FROM comment c "
            "WHERE c.post_id = p.post_id) DESC, post_id LIMIT ?", (limit,))]

    def newest_ids(self, limit):
        return [r[0] for r in self._all(
            f"SELECT post_id FROM post WHERE {_ORIGINAL} ORDER BY post_id DESC LIMIT ?", (limit,))]

    def post_count(self):
        return self._all(f"SELECT COUNT(*) FROM post WHERE {_ORIGINAL}")[0][0]

    def all_posts(self):
        ids = [r[0] for r in self._all(f"SELECT post_id FROM post WHERE {_ORIGINAL} ORDER BY post_id")]
        return [self.read_post(i, None) for i in ids]
