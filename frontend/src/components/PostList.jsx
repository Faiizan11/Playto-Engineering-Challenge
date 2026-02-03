import React, { useEffect, useState } from 'react';
import api from '../api';
import { Link } from 'react-router-dom';
import { MessageSquare, ThumbsUp, LogOut } from 'lucide-react';
import Leaderboard from './Leaderboard';
import { useNavigate } from 'react-router-dom';

const PostList = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const username = localStorage.getItem('username');

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await api.get('posts/');
      setPosts(response.data.results);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching posts', error);
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login');
  };

  const handleLike = async (e, post) => {
    e.preventDefault(); // Prevent navigation if clicked on like button
    e.stopPropagation();
    try {
      const response = await api.post(`posts/${post.id}/like/`);
      const newStatus = response.data.status === 'liked';
      
      setPosts(posts.map(p => {
        if (p.id === post.id) {
            return {
                ...p,
                likes_count: newStatus ? p.likes_count + 1 : p.likes_count - 1,
                is_liked: newStatus
            };
        }
        return p;
      }));
    } catch (error) {
      console.error('Error liking post', error);
    }
  };

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Community Feed</h1>
        <div className="flex items-center space-x-4">
            {username && <span className="text-gray-600">Hello, <b>{username}</b></span>}
            <button 
                onClick={handleLogout}
                className="flex items-center space-x-1 text-red-500 hover:text-red-700 font-medium"
            >
                <LogOut size={18} />
                <span>Logout</span>
            </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Feed */}
        <div className="lg:w-2/3 space-y-6">
          {posts.map(post => (
            <div key={post.id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow overflow-hidden">
                <Link to={`/post/${post.id}`} className="block p-6">
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center">
                            <div className="bg-blue-100 text-blue-600 rounded-full w-10 h-10 flex items-center justify-center font-bold mr-3">
                                {post.author.username.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-800">{post.author.username}</h3>
                                <span className="text-xs text-gray-500">{new Date(post.created_at).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>
                    
                    <p className="text-gray-700 mb-6 line-clamp-3">
                        {post.content}
                    </p>

                    <div className="flex items-center space-x-6 text-gray-500">
                        <button 
                            onClick={(e) => handleLike(e, post)}
                            className={`flex items-center space-x-2 transition-colors z-10 ${
                                post.is_liked ? 'text-blue-600' : 'hover:text-blue-600'
                            }`}
                        >
                            <ThumbsUp size={18} fill={post.is_liked ? "currentColor" : "none"} />
                            <span>{post.likes_count}</span>
                        </button>
                        <div className="flex items-center space-x-2">
                            <MessageSquare size={18} />
                            <span>{post.comments_count} Comments</span>
                        </div>
                    </div>
                </Link>
            </div>
          ))}
        </div>

        {/* Sidebar */}
        <div className="lg:w-1/3">
            <Leaderboard />
        </div>
      </div>
    </div>
  );
};

export default PostList;
