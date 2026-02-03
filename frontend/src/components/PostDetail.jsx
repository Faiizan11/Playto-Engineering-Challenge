import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api';
import Comment from './Comment';
import { ThumbsUp, MessageSquare, ArrowLeft } from 'lucide-react';
import Leaderboard from './Leaderboard';

const PostDetail = () => {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [commentContent, setCommentContent] = useState('');
  const [likes, setLikes] = useState(0);
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    fetchPost();
  }, [id]);

  const fetchPost = async () => {
    try {
      const response = await api.get(`posts/${id}/`);
      setPost(response.data);
      setLikes(response.data.likes_count);
      setIsLiked(response.data.is_liked);
    } catch (error) {
      console.error('Error fetching post', error);
    }
  };

  const handleLike = async () => {
    try {
      const response = await api.post(`posts/${id}/like/`);
      if (response.data.status === 'liked') {
        setLikes(likes + 1);
        setIsLiked(true);
      } else {
        setLikes(likes - 1);
        setIsLiked(false);
      }
    } catch (error) {
      console.error('Error liking post', error);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('comments/', {
        content: commentContent,
        post_id: id
      });
      // Refresh post to show new comment at top level or update comment count
      fetchPost();
      setCommentContent('');
    } catch (error) {
      console.error('Error adding comment', error);
    }
  };

  if (!post) return <div className="text-center mt-10">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content */}
        <div className="lg:w-2/3">
            <Link to="/" className="inline-flex items-center text-gray-500 hover:text-blue-600 mb-4">
                <ArrowLeft size={16} className="mr-1" /> Back to Feed
            </Link>

            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">{post.author.username}</h2>
                        <span className="text-sm text-gray-500">{new Date(post.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
                
                <p className="text-gray-800 text-lg mb-6 leading-relaxed">
                    {post.content}
                </p>

                <div className="flex items-center space-x-6 border-t pt-4">
                    <button 
                        onClick={handleLike}
                        className={`flex items-center space-x-2 px-4 py-2 rounded transition-colors ${
                            isLiked ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-50 text-gray-600'
                        }`}
                    >
                        <ThumbsUp size={20} fill={isLiked ? "currentColor" : "none"} />
                        <span className="font-medium">{likes} Likes</span>
                    </button>
                    <div className="flex items-center space-x-2 text-gray-600 px-4 py-2">
                        <MessageSquare size={20} />
                        <span className="font-medium">{post.comments.length} Comments</span>
                    </div>
                </div>
            </div>

            {/* Comment Form */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <h3 className="text-lg font-bold mb-4">Leave a comment</h3>
                <form onSubmit={handleCommentSubmit}>
                    <textarea
                        value={commentContent}
                        onChange={(e) => setCommentContent(e.target.value)}
                        className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none mb-4"
                        rows="3"
                        placeholder="Share your thoughts..."
                        required
                    />
                    <div className="flex justify-end">
                        <button 
                            type="submit"
                            className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                        >
                            Post Comment
                        </button>
                    </div>
                </form>
            </div>

            {/* Comments Tree */}
            <div className="space-y-6">
                {post.comments.map(comment => (
                    <Comment 
                        key={comment.id} 
                        comment={comment} 
                        postId={post.id} 
                    />
                ))}
            </div>
        </div>

        {/* Sidebar */}
        <div className="lg:w-1/3">
            <Leaderboard />
        </div>
      </div>
    </div>
  );
};

export default PostDetail;
