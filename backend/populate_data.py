import os
import django
import random
from datetime import timedelta
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth.models import User
from feed.models import Post, Comment, Like
from rest_framework.authtoken.models import Token

def create_users(n=10):
    users = []
    for i in range(n):
        user, created = User.objects.get_or_create(username=f'user{i+1}')
        if created:
            user.set_password('password')
            user.save()
            Token.objects.create(user=user)
        users.append(user)
    return users

def create_posts(users, n=5):
    posts = []
    for i in range(n):
        author = random.choice(users)
        post = Post.objects.create(author=author, content=f'This is post {i+1} by {author.username}')
        posts.append(post)
    return posts

def create_comments(users, posts, n=20):
    comments = []
    # Create top level comments
    for i in range(n):
        post = random.choice(posts)
        author = random.choice(users)
        comment = Comment.objects.create(post=post, author=author, content=f'Comment {i+1} on post {post.id}')
        comments.append(comment)
    
    # Create nested comments
    for i in range(n):
        parent = random.choice(comments)
        author = random.choice(users)
        reply = Comment.objects.create(post=parent.post, author=author, content=f'Reply to comment {parent.id}', parent=parent)
        comments.append(reply)

def create_likes(users, posts, comments):
    # Likes on posts
    for post in posts:
        # Random number of likes
        num_likes = random.randint(0, len(users))
        likers = random.sample(users, num_likes)
        for user in likers:
            Like.objects.get_or_create(user=user, post=post)

    # Likes on comments
    for comment in comments:
        num_likes = random.randint(0, len(users)//2)
        likers = random.sample(users, num_likes)
        for user in likers:
            Like.objects.get_or_create(user=user, comment=comment)

if __name__ == '__main__':
    print("Creating users...")
    users = create_users()
    print("Creating posts...")
    posts = create_posts(users)
    print("Creating comments...")
    create_comments(users, posts)
    print("Creating likes...")
    all_comments = Comment.objects.all()
    create_likes(users, posts, all_comments)
    print("Done!")
