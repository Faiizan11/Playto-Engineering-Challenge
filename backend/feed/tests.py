from django.test import TestCase
from django.contrib.auth.models import User
from .models import Post, Comment, Like
from django.utils import timezone
from datetime import timedelta
from django.db.utils import IntegrityError
from rest_framework.test import APIClient

class LeaderboardTests(TestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(username='user1', password='password')
        self.user2 = User.objects.create_user(username='user2', password='password')
        self.user3 = User.objects.create_user(username='user3', password='password')
        
        self.post1 = Post.objects.create(author=self.user1, content="Post 1")
        self.comment1 = Comment.objects.create(post=self.post1, author=self.user2, content="Comment 1")

        self.client = APIClient()

    def test_karma_calculation(self):
        # User 1 gets 1 like on post (5 karma)
        Like.objects.create(user=self.user2, post=self.post1)
        
        # User 2 gets 1 like on comment (1 karma)
        Like.objects.create(user=self.user1, comment=self.comment1)
        
        response = self.client.get('/api/leaderboard/')
        data = response.data
        
        # Check user1 karma
        user1_entry = next((item for item in data if item['username'] == 'user1'), None)
        self.assertIsNotNone(user1_entry)
        self.assertEqual(user1_entry['karma'], 5)
        
        # Check user2 karma
        user2_entry = next((item for item in data if item['username'] == 'user2'), None)
        self.assertIsNotNone(user2_entry)
        self.assertEqual(user2_entry['karma'], 1)

    def test_karma_time_window(self):
        # Old like (> 24h ago)
        old_time = timezone.now() - timedelta(hours=25)
        like = Like.objects.create(user=self.user2, post=self.post1)
        like.created_at = old_time
        like.save()
        
        response = self.client.get('/api/leaderboard/')
        data = response.data
        
        # User 1 should have 0 karma (or not be in list if 0 karma is filtered, but my implementation shows 0 if no likes in window? No, I filter likes in window, so count is 0)
        # Wait, my implementation uses `user_scores` dict. If count is 0, it won't be in dict unless I init it.
        # My implementation loops over querysets. If queryset empty, user not in dict.
        
        user1_entry = next((item for item in data if item['username'] == 'user1'), None)
        # If user not in top 5 or has 0 score, might not appear.
        if user1_entry:
            self.assertEqual(user1_entry['karma'], 0)
        else:
            # This is also valid if we only show users with score > 0, but my code shows top 5 regardless of score being 0?
            # My code: `sorted_scores = sorted(user_scores.items(), ...)`
            # If user has no likes in 24h, they are not in `post_karma` or `comment_karma`.
            # So they won't be in `user_scores`.
            pass

    def test_like_concurrency_constraint(self):
        # Test DB constraint
        Like.objects.create(user=self.user1, post=self.post1)
        with self.assertRaises(IntegrityError):
            Like.objects.create(user=self.user1, post=self.post1)

    def test_like_mutual_exclusivity(self):
        # Cannot like both post and comment in same row (model structure prevents this physically by FKs, but check logic)
        # My model has both fields nullable.
        like = Like(user=self.user1, post=self.post1, comment=self.comment1)
        with self.assertRaises(Exception): # ValidationError or IntegrityError depending on when it's caught
             like.full_clean()
             like.save()

class FeedPerformanceTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='user', password='password')
        self.post = Post.objects.create(author=self.user, content="Post")
        
        # Create nested comments
        parent = None
        for i in range(10):
            comment = Comment.objects.create(post=self.post, author=self.user, content=f"Comment {i}", parent=parent)
            parent = comment
        
        self.client = APIClient()

    def test_post_detail_query_count(self):
        # Fetch post detail
        # Queries:
        # 1. Get Post (with author and likes count and is_liked)
        # 2. Get Comments (with author and likes count and is_liked)
        
        self.client.force_authenticate(user=self.user)
        
        with self.assertNumQueries(2): # 2 queries executed
            response = self.client.get(f'/api/posts/{self.post.id}/')
            self.assertEqual(response.status_code, 200)
