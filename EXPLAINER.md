# Explainer

## The Tree: Nested Comments

### Modeling
I modeled the nested comments using a standard Adjacency List pattern in the `Comment` model:
```python
parent = models.ForeignKey('self', on_delete=models.CASCADE, null=True, blank=True, related_name='replies')
```
This allows for infinite nesting.

### Serialization & Optimization (N+1 Solution)
The naive approach to serializing a tree of comments is to have the serializer recursively fetch replies. This leads to the N+1 problem, where fetching a post with 50 comments triggers 50+ queries (one for each comment's replies).

**My Solution:**
1.  **Fetch all comments in one query**: In `PostViewSet.retrieve`, I fetch all comments for the post in a single SQL query:
    ```python
    comments = Comment.objects.filter(post=instance).select_related('author').annotate(...).order_by('created_at')
    ```
2.  **In-Memory Tree Construction**: I iterate over the flat list of comments in Python to reconstruct the tree structure. I assign a `replies_list` attribute to each comment object.
    ```python
    comment_dict = {c.id: c for c in comments}
    for comment in comments:
        if comment.parent_id:
            parent = comment_dict.get(comment.parent_id)
            if parent:
                parent.replies_list.append(comment)
        else:
            top_level_comments.append(comment)
    ```
3.  **Serializer Usage**: The `CommentSerializer` uses a `SerializerMethodField` to access this pre-populated `replies_list`.
    ```python
    def get_replies(self, obj):
        if hasattr(obj, 'replies_list'):
            return CommentSerializer(obj.replies_list, many=True, context=self.context).data
        return []
    ```

**Result**: Loading a post with any number of comments always results in exactly **2 queries** (1 for Post, 1 for Comments). This was verified in `feed/tests.py`.

## The Math: Leaderboard

The requirement was to calculate Karma earned in the last 24 hours without storing it in a static field.

**Logic**:
1.  Define `time_threshold = now - 24h`.
2.  Query `Like` table for likes created after threshold.
3.  Split into:
    *   Likes on Posts (Worth 5 points): Filter `post__isnull=False`. Group by `post__author`.
    *   Likes on Comments (Worth 1 point): Filter `comment__isnull=False`. Group by `comment__author`.
4.  Aggregate scores using `Count`.
5.  Merge the two datasets in Python to get total score per user.
6.  Sort and return top 5.

**SQL Equivalent (Conceptual)**:
```sql
SELECT author_id, SUM(points) as total_karma FROM (
    SELECT post.author_id, COUNT(*) * 5 as points 
    FROM feed_like 
    JOIN feed_post ON feed_like.post_id = feed_post.id 
    WHERE feed_like.created_at > NOW() - INTERVAL '24 HOURS'
    GROUP BY post.author_id
    
    UNION ALL
    
    SELECT comment.author_id, COUNT(*) * 1 as points 
    FROM feed_like 
    JOIN feed_comment ON feed_like.comment_id = feed_comment.id 
    WHERE feed_like.created_at > NOW() - INTERVAL '24 HOURS'
    GROUP BY comment.author_id
) as scores
GROUP BY author_id
ORDER BY total_karma DESC
LIMIT 5;
```
(Note: My Django implementation does this via two separate aggregates and a merge, which is efficient enough given the constraints and likely cleaner in ORM).

## The AI Audit

**Scenario**: Serializing the Comment Tree.

**AI Suggestion**: Initial AI prompts (simulated) often suggest using a `RecursiveField` in the serializer like this:
```python
class CommentSerializer(serializers.ModelSerializer):
    replies = serializers.SerializerMethodField()
    def get_replies(self, obj):
        return CommentSerializer(obj.replies.all(), many=True).data
```

**The Bug/Inefficiency**: The `obj.replies.all()` call inside the serializer executes a database query for *every single comment*. If you have a deep tree, this hammers the database.

**The Fix**: I rejected this approach and implemented the "Fetch All & Build Tree in Memory" strategy described above. I also added a test case `test_post_detail_query_count` in `tests.py` to strictly enforce that only 2 queries are made, ensuring the AI-suggested pattern (or any future regression) is caught immediately.
