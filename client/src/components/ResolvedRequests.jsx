import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  User, 
  MessageSquare, 
  Calendar, 
  Clock,
  BookOpen,
  RefreshCw,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';
import  apiClient  from '../api/axiosClient';

const ResolvedRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchResolvedRequests();
  }, [currentPage, filterStatus]);

  const fetchResolvedRequests = async () => {
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        sortBy: 'resolvedAt',
        sortOrder: 'desc'
      });

      if (filterStatus !== 'all') {
        params.append('status', filterStatus);
      }

      const response = await apiClient.get(`/api/supervisor/requests?${params}`);
      setRequests(response.data.data.requests);
      setTotalPages(response.data.data.pagination.pages);
    } catch (error) {
      toast.error('Failed to fetch resolved requests');
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now - new Date(date)) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'resolved':
        return <span className="badge badge-resolved">Resolved</span>;
      case 'unresolved':
        return <span className="badge badge-unresolved">Unresolved</span>;
      default:
        return <span className="badge badge-pending">Pending</span>;
    }
  };

  const filteredRequests = requests.filter(request => {
    const matchesSearch = request.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.customerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (request.supervisorResponse && request.supervisorResponse.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading resolved requests...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Resolved Requests</h2>
          <p className="text-gray-600 mt-1">
            View all completed customer support requests
          </p>
        </div>
        <button
          onClick={fetchResolvedRequests}
          className="btn btn-secondary flex items-center space-x-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search requests..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          
          <div className="flex space-x-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input"
            >
              <option value="all">All Status</option>
              <option value="resolved">Resolved</option>
              <option value="unresolved">Unresolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <div className="card text-center py-12">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No requests found
          </h3>
          <p className="text-gray-600">
            {searchTerm ? 'Try adjusting your search terms' : 'No resolved requests available'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <div key={request._id} className="card">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    {getStatusBadge(request.status)}
                    <div className="flex items-center space-x-1 text-sm text-gray-500">
                      <User className="w-4 h-4" />
                      <span>{request.customerId}</span>
                    </div>
                    <div className="flex items-center space-x-1 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>{request.category}</span>
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-500">
                    {request.resolvedAt ? formatTimeAgo(request.resolvedAt) : 'N/A'}
                  </div>
                </div>

                {/* Customer Question */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <MessageSquare className="w-4 h-4 text-gray-500" />
                    <span className="text-sm font-medium text-gray-700">Customer Question</span>
                  </div>
                  <p className="text-gray-900">{request.message}</p>
                </div>

                {/* AI Response (if any) */}
                {request.aiResponse && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <CheckCircle className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-medium text-blue-700">AI Response</span>
                    </div>
                    <p className="text-blue-900">{request.aiResponse}</p>
                  </div>
                )}

                {/* Supervisor Response */}
                {request.supervisorResponse && (
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <User className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-medium text-green-700">Supervisor Response</span>
                    </div>
                    <p className="text-green-900">{request.supervisorResponse}</p>
                  </div>
                )}

                {/* Knowledge Base Entry */}
                {request.knowledgeBaseEntryId && (
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <BookOpen className="w-4 h-4 text-purple-500" />
                      <span className="text-sm font-medium text-purple-700">Added to Knowledge Base</span>
                    </div>
                    <p className="text-purple-900 text-sm">
                      This interaction has been learned by the AI system
                    </p>
                  </div>
                )}

                {/* Timeline */}
                <div className="flex items-center justify-between text-sm text-gray-500 pt-2 border-t border-gray-200">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>Escalated: {formatDate(request.escalatedAt)}</span>
                  </div>
                  {request.resolvedAt && (
                    <div className="flex items-center space-x-1">
                      <CheckCircle className="w-4 h-4" />
                      <span>Resolved: {formatDate(request.resolvedAt)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="btn btn-secondary"
          >
            Previous
          </button>
          
          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="btn btn-secondary"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ResolvedRequests;
