import React, { useState, useEffect } from 'react';
import { Send, Bot, User, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../api/axiosClient';

const AIChat = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [knowledgeEntries, setKnowledgeEntries] = useState([]);

  // ✅ Fetch knowledge base entries
  useEffect(() => {
    fetchKnowledgeEntries();
  }, []);

  const fetchKnowledgeEntries = async () => {
    try {
      const response = await apiClient.get('/api/knowledge');
      // Handle both array and object responses
      const data = Array.isArray(response.data.data) ? response.data.data : response.data.data.entries || [];
      setKnowledgeEntries(data.slice(0, 5)); // Show top 5
    } catch (error) {
      console.error('Error fetching knowledge entries:', error);
    }
  };

  // ✅ Send chat message to AI Assistant
  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: `user-${Date.now()}-${Math.random()}`,
      type: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      // Check if user wants to call
      const wantsCall = inputMessage.toLowerCase().includes('talk to someone') || 
                       inputMessage.toLowerCase().includes('speak to') || 
                       inputMessage.toLowerCase().includes('call') ||
                       inputMessage.toLowerCase().includes('immediately');

      // ✅ Correct endpoint
      const response = await apiClient.post('/api/ai/ask', {
        customerId: `customer_${Date.now()}`,
        message: inputMessage,
        requestCall: wantsCall
      });

      const aiResponse = {
        id: `ai-${Date.now()}-${Math.random()}`,
        type: 'ai',
        content: response.data.data.aiResponse || 'Escalated to human support.',
        timestamp: new Date(),
        escalated: response.data.data.escalated,
        event: response.data.data.event,
        callInfo: response.data.data.callInfo
      };

      setMessages((prev) => [...prev, aiResponse]);

      // Handle different response types
      if (response.data.data.event === 'ai_answered') {
        toast.success('AI Assistant answered your question!');
      } else if (response.data.data.event === 'request_help') {
        toast('Question escalated to human supervisor.', { icon: 'ℹ️' });
      } else if (response.data.data.event === 'call_requested') {
        toast.success('Connecting you to a supervisor...');
        // Here you could trigger the LiveCall component or show call interface
        handleCallRequest(response.data.data.callInfo);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message.');

      const errorResponse = {
        id: `error-${Date.now()}-${Math.random()}`,
        type: 'ai',
        content: 'Sorry, I encountered an error. Please try again later.',
        timestamp: new Date(),
        error: true,
      };
      setMessages((prev) => [...prev, errorResponse]);
    } finally {
      setLoading(false);
    }
  };

  // Handle call request from AI
  const handleCallRequest = (callInfo) => {
    // This could trigger the LiveCall component or show call interface
    console.log('Call requested with info:', callInfo);
    // You could emit an event or use context to trigger the LiveCall component
    toast('Call information received. Please use the Live Call tab to join.', { icon: '📞' });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">AI Customer Assistant</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Chat with our AI assistant for instant support
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Interface */}
        <div className="lg:col-span-2">
          <div className="card h-[600px] flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center py-12">
                  <Bot className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Start a conversation
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Ask me anything about our services!
                  </p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.type === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.type === 'user'
                          ? 'bg-blue-600 text-white'
                          : message.escalated
                          ? 'bg-yellow-100 text-yellow-800 border border-yellow-200 dark:bg-yellow-900 dark:text-yellow-200 dark:border-yellow-700'
                          : message.error
                          ? 'bg-red-100 text-red-800 border border-red-200 dark:bg-red-900 dark:text-red-200 dark:border-red-700'
                          : 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-100'
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        {message.type === 'user' ? (
                          <User className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        ) : message.escalated || message.error ? (
                          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        ) : (
                          <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        )}
                        <div>
                          <p className="text-sm">{message.content}</p>
                          <p className="text-xs opacity-70 mt-1">
                            {message.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-100 px-4 py-2 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm">AI is thinking...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="border-t border-gray-200 dark:border-gray-700 p-4">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message..."
                  className="input flex-1"
                  disabled={loading}
                />
                <button
                  onClick={sendMessage}
                  disabled={loading || !inputMessage.trim()}
                  className="btn btn-primary flex items-center space-x-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Knowledge Base Sidebar */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Quick Help
            </h3>
            <div className="space-y-3">
              {knowledgeEntries.map((entry) => (
                <div key={entry._id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                  <h4 className="font-medium text-gray-900 dark:text-white text-sm mb-1">
                    {entry.question}
                  </h4>
                  <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                    {entry.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Tips</h3>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <p>• Ask about our salon hours</p>
              <p>• Inquire about pricing</p>
              <p>• Book an appointment</p>
              <p>• Learn about our services</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
