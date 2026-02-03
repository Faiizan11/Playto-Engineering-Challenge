import React, { useEffect, useState } from 'react';
import api from '../api';
import { Trophy } from 'lucide-react';

const Leaderboard = () => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await api.get('leaderboard/');
        setUsers(response.data);
      } catch (error) {
        console.error('Error fetching leaderboard', error);
      }
    };
    fetchLeaderboard();
  }, []);

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h3 className="text-lg font-bold mb-4 flex items-center">
        <Trophy className="mr-2 text-yellow-500" />
        Top 5 Users (24h)
      </h3>
      <ul>
        {users.map((user, index) => (
          <li key={user.id} className="flex justify-between items-center py-2 border-b last:border-0">
            <div className="flex items-center">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center mr-3 text-sm font-bold ${
                index === 0 ? 'bg-yellow-100 text-yellow-700' : 
                index === 1 ? 'bg-gray-100 text-gray-700' :
                index === 2 ? 'bg-orange-100 text-orange-700' : 'text-gray-500'
              }`}>
                {index + 1}
              </span>
              <span className="font-medium text-gray-800">{user.username}</span>
            </div>
            <span className="text-sm font-semibold text-blue-600">{user.karma} Karma</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Leaderboard;
