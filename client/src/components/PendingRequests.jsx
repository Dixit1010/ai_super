import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  User, 
  MessageSquare, 
  CheckCircle, 
  XCircle, 
  Send,
  AlertCircle,
  Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../api/axiosClient';


const PendingRequests = ({ onRequestUpdate }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [response, setResponse] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPendingRequests();
  }, []);

  const fetchPendingRequests = async () => {
    try {
      const response = await apiClient.get('/api/supervisor/requests?status=pending');
      setRequests(response.data.data.requests);
    } catch (error) {
      toast.error('Failed to fetch pending requests');
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveRequest = async (requestId) => {
    if (!response.trim()) {
      toast.error('Please provide a response');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post(`/api/supervisor/requests/${requestId}/resolve`, {
        response: response.trim(),
        supervisorId: 'supervisor_001',
        addToKnowledgeBase: true
      });

      toast.success('Request resolved successfully');
      setResponse('');
      setSelectedRequest(null);
      await fetchPendingRequests();
      if (onRequestUpdate) {
        onRequestUpdate();
      }
    } catch (error) {
      toast.error('Failed to resolve request');
      console.error('Error resolving request:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnresolveRequest = async (requestId) => {
    if (!window.confirm('Are you sure you want to mark this request as unresolved?')) {
      return;
    }

    try {
      await apiClient.post(`/api/supervisor/requests/${requestId}/unresolve`, {
        reason: 'Marked as unresolved by supervisor'
      });

      toast.success('Request marked as unresolved');
      await fetchPendingRequests();
      if (onRequestUpdate) {
        onRequestUpdate();
      }
    } catch (error) {
      toast.error('Failed to mark request as unresolved');
      console.error('Error marking request as unresolved:', error);
    }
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

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading pending requests...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pending Requests</h2>
          <p className="text-gray-600 mt-1">
            {requests.length} requests awaiting supervisor response
          </p>
        </div>
        <button
          onClick={fetchPendingRequests}
          className="btn btn-secondary"
        >
          Refresh
        </button>
      </div>

      {requests.length === 0 ? (
        <div className="card text-center py-12">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            All caught up!
          </h3>
          <p className="text-gray-600">
            No pending requests at the moment.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Requests List */}
          <div className="space-y-4">
            {requests.map((request) => (
              <div
                key={request._id}
                className={`card cursor-pointer transition-all duration-200 ${
                  selectedRequest?._id === request._id
                    ? 'ring-2 ring-blue-500 bg-blue-50'
                    : 'hover:shadow-md'
                }`}
                onClick={() => setSelectedRequest(request)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`badge ${getPriorityColor(request.priority)}`}>
                        {request.priority}
                      </span>
                      <span className="badge badge-pending">
                        {request.status}
                      </span>
                    </div>
                    
                    <p className="text-gray-900 font-medium mb-2">
                      {request.message}
                    </p>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <User className="w-4 h-4" />
                        <span>{request.customerId}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>{formatTimeAgo(request.escalatedAt)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-4 h-4" />
                        <span>{request.category}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Response Panel */}
          <div className="card">
            {selectedRequest ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Respond to Request
                  </h3>
                  <button
                    onClick={() => setSelectedRequest(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Customer Question:</p>
                  <p className="text-gray-900 font-medium">
                    "{selectedRequest.message}"
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Response
                  </label>
                  <textarea
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    placeholder="Type your response here..."
                    className="textarea h-32"
                    rows={4}
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => handleResolveRequest(selectedRequest._id)}
                    disabled={submitting || !response.trim()}
                    className="btn btn-success flex-1 flex items-center justify-center space-x-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Resolving...' : 'Resolve & Learn'}</span>
                  </button>
                  
                  <button
                    onClick={() => handleUnresolveRequest(selectedRequest._id)}
                    className="btn btn-danger"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-gray-500 bg-blue-50 p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4 inline mr-1" />
                  This response will be added to the AI knowledge base for future reference.
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Select a Request
                </h3>
                <p className="text-gray-600">
                  Click on a request from the list to respond
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PendingRequests;
