import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import {
  Phone,
  Users,
  BookOpen,
  BarChart3,
  Clock,
  CheckCircle,
  MessageSquare,
  Video,
  Mic
} from 'lucide-react';
import PendingRequests from './components/PendingRequests';
import ResolvedRequests from './components/ResolvedRequests';
import KnowledgeBase from './components/KnowledgeBase';
import DashboardStats from './components/DashboardStats';
import AIChat from './components/AIChat';
import LiveCall from './components/LiveCall';
import VoiceAIAssistant from './components/VoiceAIAssistant';
import ThemeToggle from './components/ThemeToggle';
import { ThemeProvider } from './contexts/ThemeContext';
import apiClient from './api/axiosClient'; // ✅ fixed import (no destructuring)

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // ✅ correct API endpoint
      const response = await apiClient.get('/api/supervisor/dashboard');
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'aichat', label: 'AI Chat', icon: MessageSquare },
    { id: 'voiceai', label: 'Voice AI', icon: Mic },
    { id: 'livecall', label: 'Live Call', icon: Video },
    { id: 'pending', label: 'Pending', icon: Clock },
    { id: 'resolved', label: 'Resolved', icon: CheckCircle },
    { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardStats stats={stats} onRefresh={fetchStats} />;
      case 'aichat':
        return <AIChat />;
      case 'voiceai':
        return <VoiceAIAssistant />;
      case 'livecall':
        return <LiveCall />;
      case 'pending':
        return <PendingRequests onRequestUpdate={fetchStats} />;
      case 'resolved':
        return <ResolvedRequests />;
      case 'knowledge':
        return <KnowledgeBase />;
      default:
        return <DashboardStats stats={stats} onRefresh={fetchStats} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
        <Toaster position="top-right" />

        {/* Header */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-lg">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  AI Supervisor Dashboard
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Human-in-the-Loop AI Support System
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                <Users className="w-4 h-4" />
                <span>Supervisor Portal</span>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                  {tab.id === 'pending' && stats?.pendingCount > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                      {stats.pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderTabContent()}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-12 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            <p>AI Supervisor Dashboard - Built with MERN Stack</p>
            <p className="mt-1">
              System Status:{' '}
              <span className="text-green-600 dark:text-green-400 font-medium">Online</span>
            </p>
          </div>
        </div>
      </footer>
      </div>
    </ThemeProvider>
  );
}

export default App;
