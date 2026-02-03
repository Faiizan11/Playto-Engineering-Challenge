import React, { useState } from 'react';
import api from '../api';
import { MessageSquare, ThumbsUp, CornerDownRight } from 'lucide-react';

const Comment = ({ comment, postId, onReplyAdded }) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [likes, setLikes] = useState(comment.likes_count);
  const [isLiked, setIsLiked] = useState(comment.is_liked);
  const [replies, setReplies] = useState(comment.replies || []);

  const handleLike = async () => {
    try {
      const response = await api.post(`comments/${comment.id}/like/`);
      if (response.data.status === 'liked') {
        setLikes(likes + 1);
        setIsLiked(true);
      } else {
        setLikes(likes - 1);
        setIsLiked(false);
      }
    } catch (error) {
      console.error('Error liking comment', error);
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('comments/', {
        content: replyContent,
        post_id: postId,
        parent: comment.id
      });
      setReplies([...replies, response.data]);
      setReplyContent('');
      setShowReplyForm(false);
      if (onReplyAdded) onReplyAdded();
    } catch (error) {
      console.error('Error adding reply', error);
    }
  };

  return (
    <div className="border-l-2 border-gray-200 pl-4 mb-4">
      <div className="bg-gray-50 p-3 rounded">
        <div className="flex justify-between items-start mb-2">
          <span className="font-semibold text-sm text-gray-700">{comment.author.username}</span>
          <span className="text-xs text-gray-500">{new Date(comment.created_at).toLocaleDateString()}</span>
        </div>
        <p className="text-gray-800 mb-3">{comment.content}</p>
        
        <div className="flex items-center space-x-4 text-sm text-gray-500">
          <button 
            onClick={handleLike} 
            className={`flex items-center space-x-1 hover:text-blue-600 ${isLiked ? 'text-blue-600' : ''}`}
          >
            <ThumbsUp size={14} />
            <span>{likes}</span>
          </button>
          
          <button 
            onClick={() => setShowReplyForm(!showReplyForm)}
            className="flex items-center space-x-1 hover:text-blue-600"
          >
            <MessageSquare size={14} />
            <span>Reply</span>
          </button>
        </div>

        {showReplyForm && (
          <form onSubmit={handleReplySubmit} className="mt-3">
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="w-full p-2 border rounded text-sm mb-2"
              placeholder="Write a reply..."
              rows="2"
              required
            />
            <div className="flex justify-end space-x-2">
              <button 
                type="button"
                onClick={() => setShowReplyForm(false)}
                className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
              >
                Reply
              </button>
            </div>
          </form>
        )}
      </div>

      {replies.length > 0 && (
        <div className="mt-4">
          {replies.map(reply => (
            <Comment 
              key={reply.id} 
              comment={reply} 
              postId={postId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Comment;
