import React, { useState, useEffect, useRef } from 'react';
import { 
  Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Users, AlertCircle, CheckCircle 
} from 'lucide-react';
import { Room, RoomEvent, Track } from 'livekit-client';
import toast from 'react-hot-toast';
import apiClient from '../api/axiosClient';

const LiveCall = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [roomName, setRoomName] = useState('ai-supervisor-room');
  const [participantName, setParticipantName] = useState('Supervisor');
  const [participants, setParticipants] = useState([]);
  const [isLiveKitConfigured, setIsLiveKitConfigured] = useState(false);
  const [voiceSessionId, setVoiceSessionId] = useState(null);
  const [question, setQuestion] = useState('');
  const [supervisorResponses, setSupervisorResponses] = useState([]);
  const [error, setError] = useState(null);

  const roomRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localAudioRef = useRef(null);

  useEffect(() => {
    checkLiveKitConfiguration();
    return () => {
      endCall();
    };
  }, []);

  const checkLiveKitConfiguration = async () => {
    try {
      const response = await apiClient.get('/api/livekit/config');
      setIsLiveKitConfigured(response.data.data.isConfigured);
      if (!response.data.data.isConfigured) {
        setError('LiveKit not configured. Please set up environment variables.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to check LiveKit configuration');
    }
  };

  const startCall = async () => {
    if (!isLiveKitConfigured) {
      toast.error('LiveKit not configured');
      return;
    }
    if (!roomName.trim() || !participantName.trim()) {
      toast.error('Please enter room name and participant name');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      // 1️⃣ Initialize Voice AI Session
      const voiceResponse = await apiClient.post('/api/voice-ai/call/initialize', {
        participantName: participantName.trim(),
        roomName: roomName.trim(),
      });
      setVoiceSessionId(voiceResponse.data.data.sessionId);

      // 2️⃣ Get LiveKit Token
      const tokenResponse = await apiClient.post('/api/livekit/token', {
        roomName: roomName.trim(),
        participantName: participantName.trim(),
        participantIdentity: `supervisor-${Date.now()}`
      });
      const { token, wsUrl } = tokenResponse.data.data;

      // 3️⃣ Connect to LiveKit
      const room = new Room();
      roomRef.current = room;

      room.on(RoomEvent.Connected, () => {
        setIsConnected(true);
        setIsConnecting(false);
        toast.success('Connected to call');
      });

      room.on(RoomEvent.Disconnected, () => {
        setIsConnected(false);
        setIsConnecting(false);
        setParticipants([]);
        toast.info('Call ended');
      });

      room.on(RoomEvent.ParticipantConnected, (p) => {
        setParticipants(prev => [...prev, p]);
        toast.success(`${p.identity} joined`);
      });

      room.on(RoomEvent.ParticipantDisconnected, (p) => {
        setParticipants(prev => prev.filter(part => part.identity !== p.identity));
        toast.info(`${p.identity} left`);
      });

      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
          track.attach(remoteVideoRef.current);
        }
        if (track.kind === Track.Kind.Audio && localAudioRef.current) {
          track.attach(localAudioRef.current);
        }
      });

      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach();
      });

      await room.connect(wsUrl, token);
      await room.localParticipant.enableCameraAndMicrophone();

    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to start call');
      setIsConnecting(false);
      toast.error('Failed to start call');
    }
  };

  const endCall = async () => {
    try {
      if (voiceSessionId) {
        await apiClient.post('/api/voice-ai/call/end', { sessionId: voiceSessionId });
        setVoiceSessionId(null);
      }
      if (roomRef.current) {
        await roomRef.current.disconnect();
        roomRef.current = null;
      }
      setIsConnected(false);
      setIsConnecting(false);
      setParticipants([]);
      setSupervisorResponses([]);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleMute = async () => {
    if (roomRef.current) {
      await roomRef.current.localParticipant.setMicrophoneEnabled(isMuted);
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = async () => {
    if (roomRef.current) {
      await roomRef.current.localParticipant.setCameraEnabled(!isVideoEnabled);
      setIsVideoEnabled(!isVideoEnabled);
    }
  };

  const sendQuestion = async () => {
    if (!question.trim() || !voiceSessionId) return;
    try {
      const resp = await apiClient.post('/api/voice-ai/call/question', {
        sessionId: voiceSessionId,
        question: question.trim()
      });
      setQuestion('');
      toast.success('Question sent');
      // Optionally push supervisor response immediately if returned
      if (resp.data.data.supervisorResponse) {
        setSupervisorResponses(prev => [...prev, resp.data.data.supervisorResponse]);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to send question');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Live Video Call</h2>
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4" />
          <span>{participants.length + (isConnected ? 1 : 0)} participants</span>
        </div>
      </div>

      {error && (
        <div className="card bg-red-50 p-3 rounded">
          <AlertCircle className="w-5 h-5 text-red-500 inline mr-2" />
          {error}
        </div>
      )}

      {/* Call Controls */}
      {!isConnected ? (
        <button onClick={startCall} className="btn btn-primary">
          {isConnecting ? 'Connecting...' : 'Start Call'}
        </button>
      ) : (
        <div className="flex space-x-2">
          <button onClick={toggleMute} className="btn">{isMuted ? <MicOff /> : <Mic />}</button>
          <button onClick={toggleVideo} className="btn">{isVideoEnabled ? <Video /> : <VideoOff />}</button>
          <button onClick={endCall} className="btn btn-danger"><PhoneOff /></button>
        </div>
      )}

      {/* Local Video */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3>Your Video</h3>
          <video ref={localVideoRef} autoPlay muted className="w-full h-64 bg-black" />
        </div>

        <div className="card">
          <h3>Customer Video</h3>
          <video ref={remoteVideoRef} autoPlay className="w-full h-64 bg-black" />
        </div>
      </div>

      {/* Voice AI Question */}
      {isConnected && (
        <div className="card space-y-2">
          <h3>Ask Question</h3>
          <div className="flex space-x-2">
            <input 
              type="text" 
              value={question} 
              onChange={e => setQuestion(e.target.value)} 
              className="input flex-1" 
              placeholder="Type your question..." 
            />
            <button onClick={sendQuestion} className="btn btn-primary">Send</button>
          </div>

          <div>
            <h4>Supervisor Responses</h4>
            {supervisorResponses.map((resp, idx) => (
              <div key={idx} className="p-2 bg-gray-100 rounded mb-1">{resp}</div>
            ))}
          </div>
        </div>
      )}

      <audio ref={localAudioRef} autoPlay playsInline />
    </div>
  );
};

export default LiveCall;
