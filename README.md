# Human-in-the-Loop AI Supervisor

A MERN stack application that simulates an AI customer support system where unknown queries are escalated to human supervisors, and the AI learns from their responses.

## 🎯 Project Overview

This system simulates a customer support scenario where:
- AI agent handles incoming calls/messages
- Known questions are answered automatically
- Unknown questions are escalated to human supervisors
- Supervisors respond via web dashboard
- AI learns from supervisor responses and updates knowledge base

## 🏗️ Architecture

- **Backend**: Express.js + MongoDB + Mongoose
- **Frontend**: React + Vite + Tailwind CSS
- **Database**: MongoDB (local or Atlas)
- **Communication**: RESTful API with Axios

## 📁 Project Structure

```
human-in-loop-ai-supervisor/
├── README.md
├── package.json
├── server/                 # Backend Express server
│   ├── server.js
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   └── utils/
├── client/                 # Frontend React app
│   ├── src/
│   │   ├── components/
│   │   └── api/
│   └── package.json
└── .env.example
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas account)
- npm or yarn

### Installation

#### Option 1: Automated Setup (Recommended)
```bash
# For Unix/Linux/Mac
chmod +x setup.sh
./setup.sh

# For Windows
setup.bat
```

#### Option 2: Manual Setup
1. **Install dependencies:**
   ```bash
   npm run install-all
   ```

2. **Environment setup:**
   ```bash
   cp env.example .env
   # Edit .env with your MongoDB connection string
   ```

3. **Seed the database (optional):**
   ```bash
   cd server && npm run seed
   ```

4. **Start development servers:**
   ```bash
   npm run dev
   ```

This will start:
- Backend server on `http://localhost:5000`
- Frontend app on `http://localhost:5173`

## 🔧 API Endpoints

### AI Routes
- `POST /api/ai/call` - Simulate incoming call/message
- `GET /api/ai/knowledge` - Get AI knowledge base

### Supervisor Routes
- `GET /api/supervisor/requests` - Get all requests
- `PUT /api/supervisor/requests/:id/resolve` - Resolve a request
- `PUT /api/supervisor/requests/:id/unresolve` - Mark as unresolved

### Knowledge Routes
- `GET /api/knowledge` - Get all knowledge entries
- `POST /api/knowledge` - Add new knowledge entry
- `PUT /api/knowledge/:id` - Update knowledge entry

### LiveKit Routes
- `POST /api/livekit/token` - Generate LiveKit access token
- `GET /api/livekit/config` - Get LiveKit configuration status

### Voice AI Routes
- `POST /api/voice-ai/call/initialize` - Initialize voice call session
- `POST /api/voice-ai/call/question` - Process voice question
- `POST /api/voice-ai/call/supervisor-response` - Handle supervisor response
- `POST /api/voice-ai/call/end` - End voice call session
- `GET /api/voice-ai/call/status` - Get active calls status

## 🎨 Features

### AI Assistant Features
- ✅ **Smart Question Processing**: Answers known questions, escalates unknown ones
- ✅ **Live Call Integration**: Triggers video calls when customers request immediate help
- ✅ **Voice AI Assistant**: Real-time voice interaction with LiveKit integration
- ✅ **Knowledge Base Learning**: Updates from supervisor responses for future use
- ✅ **Event-driven Architecture**: Triggers `request_help` and `call_requested` events
- ✅ **Professional Tone**: Polite, helpful responses with clear escalation paths

### Backend Features
- ✅ Modular Express server structure
- ✅ MongoDB with Mongoose ODM
- ✅ Request lifecycle management (Pending → Resolved/Unresolved)
- ✅ Knowledge base auto-updates
- ✅ Error handling and logging
- ✅ Environment configuration

### Frontend Features
- ✅ React dashboard with Vite
- ✅ Pending/Resolved/Unresolved request tabs
- ✅ Knowledge base viewer
- ✅ Supervisor response interface
- ✅ Clean Tailwind CSS styling
- ✅ Axios API integration

## 🧪 Testing the System

### 1. Seed the Database
```bash
cd server && npm run seed
```
This populates the knowledge base with sample salon data.

### 2. Test AI Responses
```bash
# Known question (should be answered by AI)
curl -X POST http://localhost:5000/api/ai/call \
  -H "Content-Type: application/json" \
  -d '{"message": "What are your salon hours?", "customerId": "customer123"}'

# Unknown question (should be escalated to supervisor)
curl -X POST http://localhost:5000/api/ai/call \
  -H "Content-Type: application/json" \
  -d '{"message": "Do you have any special promotions this month?", "customerId": "customer456"}'
```

### 3. Supervisor Dashboard Testing
1. **Open the dashboard:** Visit `http://localhost:5173`
2. **Check pending requests:** Navigate to "Pending Requests" tab
3. **Respond to requests:** Click on a pending request and provide an answer
4. **View resolved requests:** Check "Resolved Requests" tab
5. **Manage knowledge base:** Use "Knowledge Base" tab to add/edit entries

### 4. API Testing Examples
```bash
# Get all pending requests
curl http://localhost:5000/api/supervisor/requests?status=pending

# Get knowledge base entries
curl http://localhost:5000/api/knowledge

# Get dashboard statistics
curl http://localhost:5000/api/supervisor/stats

# Health check
curl http://localhost:5000/health
```

### 5. Complete Workflow Test
1. Send an unknown question via API
2. Check it appears in pending requests on dashboard
3. Respond as supervisor
4. Verify the response is added to knowledge base
5. Send the same question again - it should now be answered by AI

### 6. LiveKit Video Call Testing
1. **Setup LiveKit**: Get API credentials from [LiveKit Cloud](https://cloud.livekit.io/)
2. **Configure Environment**: Add LiveKit credentials to `.env` file
3. **Start Video Call**: Navigate to "Live Call" tab and click "Start Call"
4. **Test Features**: 
   - Mute/unmute microphone
   - Enable/disable camera
   - View participant list
   - End call functionality

### 7. AI Assistant Testing
1. **Test Known Questions**: Ask about salon hours, services, etc.
2. **Test Unknown Questions**: Ask about bridal services, special offers
3. **Test Call Requests**: Say "I need to talk to someone" or "Can I speak to a supervisor?"
4. **Run Test Script**: `node test-ai-assistant.js` for automated testing

### 8. Voice AI Assistant Testing
1. **Initialize Voice Call**: Start a voice session with caller ID
2. **Test Voice Questions**: Ask questions via voice interface
3. **Test Escalation**: Ask unknown questions to trigger supervisor escalation
4. **Test Supervisor Response**: Respond to escalated questions
5. **Run Voice Test Script**: `node test-voice-ai-assistant.js` for automated testing

## 🔄 Request Lifecycle

1. **Incoming Call** → AI processes message
2. **Known Question** → AI responds directly
3. **Unknown Question** → Escalated to supervisor (status: Pending)
4. **Supervisor Response** → Knowledge base updated, request resolved
5. **Timeout** → Request marked as unresolved

## 🛠️ Development

### Backend Development
```bash
cd server
npm run dev
```

### Frontend Development
```bash
cd client
npm run dev
```

### Database Seeding
The system includes sample data for a fake salon business. Knowledge base entries are automatically created when supervisors respond to requests.

## 📝 Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-supervisor
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-here

# LiveKit Configuration (Required for video calls)
LIVEKIT_API_KEY=your-livekit-api-key
LIVEKIT_API_SECRET=your-livekit-api-secret
LIVEKIT_URL=wss://your-livekit-url
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details
