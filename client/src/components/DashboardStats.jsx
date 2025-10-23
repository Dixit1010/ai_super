import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  Users, 
  TrendingUp, 
  RefreshCw,
  MessageSquare,
  Timer
} from 'lucide-react';
import toast from 'react-hot-toast';
import  apiClient  from '../api/axiosClient';

const DashboardStats = ({ stats, onRefresh }) => {
  const [loading, setLoading] = useState(false);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      await onRefresh();
      toast.success('Stats updated successfully');
    } catch (error) {
      toast.error('Failed to refresh stats');
    } finally {
      setLoading(false);
    }
  };

  if (!stats) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading dashboard...</p>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Pending Requests',
      value: stats.pendingCount,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      description: 'Awaiting supervisor response'
    },
    {
      title: 'Resolved Requests',
      value: stats.resolvedCount,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      description: 'Successfully handled'
    },
    {
      title: 'Unresolved Requests',
      value: stats.unresolvedCount,
      icon: XCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      description: 'Timed out or failed'
    },
    {
      title: 'Total Requests',
      value: stats.totalRequests,
      icon: MessageSquare,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      description: 'All time requests'
    }
  ];

  const additionalStats = [
    {
      title: 'Recent Activity',
      value: stats.recentRequests,
      icon: TrendingUp,
      description: 'Requests in last 24 hours'
    },
    {
      title: 'Avg Resolution Time',
      value: `${stats.avgResolutionTime} min`,
      icon: Timer,
      description: 'Average time to resolve'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
          <p className="text-gray-600 mt-1">
            Monitor AI performance and supervisor activity
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="btn btn-secondary flex items-center space-x-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{stat.description}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Additional Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {additionalStats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="card">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gray-100 rounded-lg">
                  <Icon className="w-6 h-6 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.description}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => window.location.href = '#pending'}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 text-left"
          >
            <Clock className="w-8 h-8 text-yellow-600 mb-2" />
            <h4 className="font-medium text-gray-900">Review Pending</h4>
            <p className="text-sm text-gray-600 mt-1">
              {stats.pendingCount} requests need attention
            </p>
          </button>
          
          <button
            onClick={() => window.location.href = '#knowledge'}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 text-left"
          >
            <Users className="w-8 h-8 text-blue-600 mb-2" />
            <h4 className="font-medium text-gray-900">Knowledge Base</h4>
            <p className="text-sm text-gray-600 mt-1">
              Manage AI learning database
            </p>
          </button>
          
          <button
            onClick={handleRefresh}
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200 text-left"
          >
            <RefreshCw className="w-8 h-8 text-green-600 mb-2" />
            <h4 className="font-medium text-gray-900">Refresh Data</h4>
            <p className="text-sm text-gray-600 mt-1">
              Update all dashboard metrics
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardStats;
