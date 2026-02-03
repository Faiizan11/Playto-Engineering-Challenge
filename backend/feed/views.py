from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated
from django.db.models import Count, Q, Exists, OuterRef
from django.utils import timezone
from datetime import timedelta
from .models import Post, Comment, Like
from .serializers import PostSerializer, PostDetailSerializer, CommentSerializer, CreateCommentSerializer, UserSerializer
from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404

class PostViewSet(viewsets.ModelViewSet):
    queryset = Post.objects.all()
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return PostDetailSerializer
        return PostSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = Post.objects.select_related('author').annotate(
            likes_count=Count('likes', distinct=True),
            comments_count=Count('comments', distinct=True)
        )
        if user.is_authenticated:
            queryset = queryset.annotate(
                is_liked=Exists(Like.objects.filter(user=user, post=OuterRef('pk')))
            )
        return queryset.order_by('-created_at')

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        
        # Efficiently fetch comments
        comments = Comment.objects.filter(post=instance).select_related('author').annotate(
            likes_count=Count('likes')
        ).order_by('created_at')

        if request.user.is_authenticated:
             comments = comments.annotate(
                is_liked=Exists(Like.objects.filter(user=request.user, comment=OuterRef('pk')))
            )

        # Build tree
        comment_dict = {c.id: c for c in comments}
        top_level_comments = []
        
        for comment in comments:
            comment.replies_list = [] # Initialize
        
        for comment in comments:
            if comment.parent_id:
                parent = comment_dict.get(comment.parent_id)
                if parent:
                    parent.replies_list.append(comment)
            else:
                top_level_comments.append(comment)
        
        instance.top_level_comments = top_level_comments
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)
    
    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        post = self.get_object()
        user = request.user
        try:
            like, created = Like.objects.get_or_create(user=user, post=post)
            if not created:
                like.delete()
                return Response({'status': 'unliked'}, status=status.HTTP_200_OK)
            return Response({'status': 'liked'}, status=status.HTTP_201_CREATED)
        except Exception as e:
            # Handle race conditions or db errors
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class CommentViewSet(viewsets.ModelViewSet):
    queryset = Comment.objects.all()
    serializer_class = CreateCommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def perform_create(self, serializer):
        post_id = self.request.data.get('post_id')
        post = get_object_or_404(Post, pk=post_id)
        serializer.save(author=self.request.user, post=post)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def like(self, request, pk=None):
        comment = self.get_object()
        user = request.user
        try:
            like, created = Like.objects.get_or_create(user=user, comment=comment)
            if not created:
                like.delete()
                return Response({'status': 'unliked'}, status=status.HTTP_200_OK)
            return Response({'status': 'liked'}, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class LeaderboardView(generics.ListAPIView):
    permission_classes = [IsAuthenticatedOrReadOnly]
    
    def list(self, request, *args, **kwargs):
        # Calculate Karma in last 24h
        time_threshold = timezone.now() - timedelta(hours=24)
        
        # Likes on user's posts
        # Note: We want to count likes RECEIVED by the user.
        # Like.post.author is the receiver.
        
        post_karma = Like.objects.filter(
            created_at__gte=time_threshold,
            post__isnull=False
        ).values('post__author').annotate(
            score=Count('id') * 5
        ).order_by()
        
        # Likes on user's comments
        comment_karma = Like.objects.filter(
            created_at__gte=time_threshold,
            comment__isnull=False
        ).values('comment__author').annotate(
            score=Count('id') * 1
        ).order_by()

        # Merge
        user_scores = {}
        
        for item in post_karma:
            user_id = item['post__author']
            if user_id:
                user_scores[user_id] = user_scores.get(user_id, 0) + item['score']
                
        for item in comment_karma:
            user_id = item['comment__author']
            if user_id:
                user_scores[user_id] = user_scores.get(user_id, 0) + item['score']
        
        # Sort top 5
        sorted_scores = sorted(user_scores.items(), key=lambda x: x[1], reverse=True)[:5]
        
        # Fetch users
        top_users = []
        for user_id, score in sorted_scores:
            try:
                user = User.objects.get(id=user_id)
                top_users.append({
                    'id': user.id,
                    'username': user.username,
                    'karma': score
                })
            except User.DoesNotExist:
                continue
                
        return Response(top_users)
