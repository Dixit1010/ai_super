// client/src/components/VoiceAIAssistant.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  Bot,
  User
} from 'lucide-react';
import { Room, RoomEvent, Track } from 'livekit-client';
import toast from 'react-hot-toast';
import apiClient from '../api/axiosClient';

const VoiceAIAssistant = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [callerId, setCallerId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [conversation, setConversation] = useState([]);
  const [isLiveKitConfigured, setIsLiveKitConfigured] = useState(false);
  const [error, setError] = useState(null);
  const [activeCalls, setActiveCalls] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);

  const roomRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    checkLiveKitConfiguration();
    fetchActiveCalls();

    const interval = setInterval(fetchActiveCalls, 5000);
    return () => {
      clearInterval(interval);
      if (roomRef.current) roomRef.current.disconnect().catch(() => {});
    };
  }, []);

  // Check server reports LiveKit configured
  const checkLiveKitConfiguration = async () => {
    try {
      const response = await apiClient.get('/api/livekit/config');
      setIsLiveKitConfigured(response.data?.data?.isConfigured || false);
      if (!response.data?.data?.isConfigured) {
        setError('LiveKit not configured. Please set up environment variables.');
      } else {
        setError(null);
      }
    } catch (err) {
      console.error('Error checking LiveKit configuration:', err);
      setError('Failed to check LiveKit configuration');
    }
  };

  const fetchActiveCalls = async () => {
    try {
      const response = await apiClient.get('/api/voice-ai/call/status');
      setActiveCalls(response.data?.data?.calls || []);
      setPendingRequests(response.data?.data?.pending || []);
    } catch (err) {
      // don't spam user; just log
      console.error('Error fetching active calls:', err);
    }
  };

  const startVoiceCall = async () => {
    if (!isLiveKitConfigured) {
      toast.error('LiveKit not configured');
      return;
    }
    if (!callerId.trim()) {
      toast.error('Please enter caller ID');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const generatedRoomName = `voice-ai-${callerId}-${Date.now()}`;
      setRoomName(generatedRoomName);

      // Server should return: { token, wsUrl, greeting }
      const resp = await apiClient.post('/api/voice-ai/call/initialize', {
        callerId: callerId.trim(),
        roomName: generatedRoomName
      });

      const { token, wsUrl, greeting } = resp.data?.data || {};
      if (!token || !wsUrl) {
        throw new Error('Missing token/wsUrl from server');
      }

      const room = new Room();
      roomRef.current = room;

      // Event listeners
      room.on(RoomEvent.Connected, () => {
        console.log('Connected to voice room');
        setIsConnected(true);
        setIsConnecting(false);
        toast.success('Voice call started');
        if (greeting) addToConversation('ai', greeting);
      });

      room.on(RoomEvent.Disconnected, () => {
        console.log('Disconnected from voice room');
        setIsConnected(false);
        setIsConnecting(false);
        toast.info('Voice call ended');
      });

      room.on(RoomEvent.ParticipantConnected, (participant) => {
        console.log('Participant connected:', participant.identity);
        toast.success(`${participant.identity} joined the call`);
      });

      room.on(RoomEvent.ParticipantDisconnected, (participant) => {
        console.log('Participant disconnected:', participant.identity);
        toast.info(`${participant.identity} left the call`);
      });

      // remote audio track subscribe
      room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
        // attach remote audio tracks to audio element
        try {
          if (track.kind === Track.Kind.Audio && remoteAudioRef.current) {
            track.attach(remoteAudioRef.current);
          }
        } catch (attachErr) {
          console.error('Error attaching track:', attachErr);
        }
      });

      // Connect to the room
      await room.connect(wsUrl, token);

      // enable microphone if available
      try {
        // Request user media and publish audio track
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const audioTrack = stream.getAudioTracks()[0];
        if (audioTrack && typeof room.localParticipant.publishTrack === 'function') {
          // publish local audio track
          await room.localParticipant.publishTrack(audioTrack);
        }
      } catch (micErr) {
        // not fatal — warn and continue (UI can still record with MediaRecorder)
        console.warn('Could not enable microphone automatically:', micErr);
      }
    } catch (err) {
      console.error('Error starting voice call:', err);
      setError(err.message || 'Failed to start voice call');
      setIsConnecting(false);
      toast.error('Failed to start voice call');
    }
  };

  const endVoiceCall = async () => {
    if (roomRef.current) {
      try {
        await roomRef.current.disconnect();
      } catch (err) {
        console.warn('Error disconnecting room:', err);
      }
      roomRef.current = null;
    }

    try {
      // Inform server (best-effort)
      await apiClient.post('/api/voice-ai/call/end', { callerId });
    } catch (err) {
      console.error('Error ending call on server:', err);
    }

    setIsConnected(false);
    setIsConnecting(false);
    setConversation([]);
    setError(null);
  };

  const toggleMute = async () => {
    if (!roomRef.current || !roomRef.current.localParticipant) return;
    try {
      // Toggle by enabling/disabling tracks published by local participant
      const pubs = roomRef.current.localParticipant?.audioTracks || [];
      pubs.forEach(pub => {
        try {
          if (pub.track?.kind === 'audio') {
            pub.track.enabled = isMuted; // flip
          }
        } catch (err) {}
      });
      setIsMuted(prev => !prev);
    } catch (err) {
      console.error('Error toggling mute:', err);
      toast.error('Could not toggle mute');
    }
  };

  // Start listening / record a short audio clip and send to server
  const startListening = async () => {
    if (isListening) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('Speech recording not supported in this browser');
      return;
    }

    setIsListening(true);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        audioChunksRef.current = [];
        // hand off to server for STT & AI answer
        await processVoiceInput(audioBlob);
        // stop all tracks to release mic
        stream.getTracks().forEach(t => t.stop());
        setIsListening(false);
      };

      mediaRecorder.start();

      // stop after 5 seconds (adjust if you want)
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
      }, 5000);
    } catch (err) {
      console.error('Could not start recording:', err);
      toast.error('Failed to access microphone');
      setIsListening(false);
    }
  };

  // Send recorded audio to backend; backend should return { response: 'text', escalated: boolean, transcription?: 'text' }
  const processVoiceInput = async (audioBlob) => {
    if (!callerId) {
      toast.error('No caller ID provided');
      return;
    }

    try {
      addToConversation('user', '...processing voice input...');
      // Prepare FormData so backend can accept audio
      const form = new FormData();
      form.append('callerId', callerId);
      form.append('roomName', roomName);
      // Convert blob to File (gives filename & type)
      const audioFile = new File([audioBlob], `recording-${Date.now()}.webm`, { type: audioBlob.type });
      form.append('audio', audioFile);

      // Server endpoint: /api/voice-ai/call/question
      const resp = await apiClient.post('/api/voice-ai/call/question', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000
      });

      const data = resp.data?.data || {};
      const aiText = data.response || data.transcription || 'No response';
      const escalated = !!data.escalated;

      // Replace last temporary message with actual user & AI messages
      // (simple approach: push final messages)
      addToConversation('user', data.transcription || 'Voice message');
      addToConversation('ai', aiText);

      if (escalated) {
        toast('Question escalated to supervisor', { icon: 'ℹ️' });
      } else {
        toast.success('AI answered the question');
      }
    } catch (err) {
      console.error('Error sending audio to server:', err);
      toast.error('Failed to process voice input');
      addToConversation('ai', 'Sorry, I could not process that audio.');
    }
  };

  // Attach remote audio tracks to the audio element
  const handleTrackSubscribed = (track) => {
    try {
      if (track.kind === Track.Kind.Audio && remoteAudioRef.current) {
        track.attach(remoteAudioRef.current);
      }
    } catch (err) {
      console.error('attach error', err);
    }
  };

  const addToConversation = (type, message) => {
    const newMessage = {
      id: `${type}-${Date.now()}-${Math.random()}`,
      type,
      message,
      timestamp: new Date()
    };
    setConversation(prev => [...prev, newMessage]);
  };

  const handleSupervisorResponse = async (requestId, responseText) => {
    try {
      await apiClient.post('/api/voice-ai/call/supervisor-response', {
        requestId,
        response: responseText,
        supervisorId: 'supervisor_001'
      });
      toast.success('Supervisor response sent to caller');
      fetchActiveCalls();
    } catch (err) {
      console.error('Error sending supervisor response:', err);
      toast.error('Failed to send supervisor response');
    }
  };

  // If LiveKit not configured, show friendly message
  if (!isLiveKitConfigured) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Voice AI Assistant</h2>
            <p className="text-gray-600 mt-1">Real-time voice AI assistant with LiveKit integration</p>
          </div>
        </div>

        <div className="card text-center py-12">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">LiveKit Not Configured</h3>
          <p className="text-gray-600 mb-4">Please configure LiveKit environment variables to enable voice calling.</p>
          <div className="text-sm text-gray-500">
            <p>Required environment variables:</p>
            <ul className="mt-2 space-y-1">
              <li>• LIVEKIT_API_KEY</li>
              <li>• LIVEKIT_API_SECRET</li>
              <li>• LIVEKIT_URL</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Main UI
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Voice AI Assistant</h2>
          <p className="text-gray-600 mt-1">Real-time voice AI assistant with LiveKit integration</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 text-sm text-gray-500">
            <Users className="w-4 h-4" />
            <span>{activeCalls.length} active calls</span>
          </div>
        </div>
      </div>

      {!isConnected && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Voice Call Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Caller ID</label>
              <input
                type="text"
                value={callerId}
                onChange={(e) => setCallerId(e.target.value)}
                className="input"
                placeholder="Enter caller ID"
                disabled={isConnecting}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Room Name</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="input"
                placeholder="Auto-generated"
                disabled
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="card bg-red-50 border-red-200">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Conversation</h3>
          <div className="h-96 overflow-y-auto space-y-4">
            {conversation.length === 0 ? (
              <div className="text-center py-12">
                <Bot className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Start a voice conversation</h3>
                <p className="text-gray-600">Click the microphone to start speaking</p>
              </div>
            ) : (
              conversation.map((message) => (
                <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${message.type === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'}`}>
                    <div className="flex items-center space-x-2 mb-1">
                      {message.type === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      <span className="text-xs opacity-75">{message.timestamp.toLocaleTimeString()}</span>
                    </div>
                    <p className="text-sm">{message.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Voice Controls</h3>
            <div className="flex items-center justify-center space-x-4">
              {!isConnected ? (
                <button onClick={startVoiceCall} disabled={isConnecting} className="btn btn-primary flex items-center space-x-2">
                  {isConnecting ? <span>Connecting...</span> : (<><Phone className="w-4 h-4" /><span>Start Voice Call</span></>)}
                </button>
              ) : (
                <>
                  <button onClick={toggleMute} className={`btn ${isMuted ? 'btn-danger' : 'btn-secondary'} flex items-center space-x-2`}>
                    {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                  </button>

                  <button onClick={startListening} disabled={isListening} className={`btn ${isListening ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}>
                    <Mic className="w-4 h-4" />
                    <span>{isListening ? 'Listening...' : 'Speak'}</span>
                  </button>

                  <button onClick={endVoiceCall} className="btn btn-danger flex items-center space-x-2">
                    <PhoneOff className="w-4 h-4" />
                    <span>End Call</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {pendingRequests.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pending Supervisor Requests</h3>
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div key={request.requestId} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900">Caller: {request.callerId}</span>
                      <Clock className="w-4 h-4 text-yellow-500" />
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{request.question}</p>
                    <div className="flex space-x-2">
                      <input type="text" placeholder="Type supervisor response..." className="input text-sm"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleSupervisorResponse(request.requestId, e.target.value);
                            e.target.value = '';
                          }
                        }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeCalls.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Calls</h3>
              <div className="space-y-2">
                {activeCalls.map((call) => (
                  <div key={call.callerId} className="flex items-center space-x-3 p-2 bg-gray-50 rounded-lg">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">{call.callerId.charAt(0).toUpperCase()}</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{call.callerId}</p>
                      <p className="text-sm text-gray-500">{call.questionsCount} questions • {Math.floor((Date.now() - new Date(call.startTime)) / 60000)}m</p>
                    </div>
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} />
    </div>
  );
};

export default VoiceAIAssistant;
