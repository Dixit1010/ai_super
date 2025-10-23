#!/bin/bash

# Human-in-the-Loop AI Supervisor Setup Script
# This script sets up the complete MERN stack project

echo "🚀 Setting up Human-in-the-Loop AI Supervisor..."
echo "=================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js (v16 or higher) first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16 or higher is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Check if MongoDB is available
if ! command -v mongod &> /dev/null && ! command -v mongosh &> /dev/null; then
    echo "⚠️  MongoDB not found locally. Make sure you have MongoDB installed or use MongoDB Atlas."
    echo "   For local MongoDB: https://docs.mongodb.com/manual/installation/"
    echo "   For MongoDB Atlas: https://www.mongodb.com/atlas"
fi

# Install root dependencies
echo "📦 Installing root dependencies..."
npm install

# Install server dependencies
echo "📦 Installing server dependencies..."
cd server
npm install
cd ..

# Install client dependencies
echo "📦 Installing client dependencies..."
cd client
npm install
cd ..

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp env.example .env
    echo "✅ .env file created. Please update it with your MongoDB connection string."
else
    echo "✅ .env file already exists"
fi

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p server/logs

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Update .env file with your MongoDB connection string"
echo "2. Start MongoDB (if using local instance)"
echo "3. Run: npm run dev (to start both server and client)"
echo "4. Or run separately:"
echo "   - Server: cd server && npm run dev"
echo "   - Client: cd client && npm run dev"
echo ""
echo "🌐 Access points:"
echo "   - Frontend: http://localhost:5173"
echo "   - Backend API: http://localhost:5000"
echo "   - Health check: http://localhost:5000/health"
echo ""
echo "🧪 To test the system:"
echo "   - Seed database: cd server && npm run seed"
echo "   - Simulate a call: curl -X POST http://localhost:5000/api/ai/call -H 'Content-Type: application/json' -d '{\"message\": \"What are your salon hours?\", \"customerId\": \"customer123\"}'"
echo ""
echo "📚 For more information, see README.md"
