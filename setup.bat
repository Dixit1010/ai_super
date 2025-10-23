@echo off
REM Human-in-the-Loop AI Supervisor Setup Script for Windows
REM This script sets up the complete MERN stack project

echo 🚀 Setting up Human-in-the-Loop AI Supervisor...
echo ==================================================

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js (v16 or higher) first.
    pause
    exit /b 1
)

echo ✅ Node.js detected

REM Install root dependencies
echo 📦 Installing root dependencies...
npm install

REM Install server dependencies
echo 📦 Installing server dependencies...
cd server
npm install
cd ..

REM Install client dependencies
echo 📦 Installing client dependencies...
cd client
npm install
cd ..

REM Create .env file if it doesn't exist
if not exist .env (
    echo 📝 Creating .env file...
    copy env.example .env
    echo ✅ .env file created. Please update it with your MongoDB connection string.
) else (
    echo ✅ .env file already exists
)

REM Create logs directory
echo 📁 Creating logs directory...
if not exist server\logs mkdir server\logs

echo.
echo 🎉 Setup completed successfully!
echo.
echo 📋 Next steps:
echo 1. Update .env file with your MongoDB connection string
echo 2. Start MongoDB (if using local instance)
echo 3. Run: npm run dev (to start both server and client)
echo 4. Or run separately:
echo    - Server: cd server ^&^& npm run dev
echo    - Client: cd client ^&^& npm run dev
echo.
echo 🌐 Access points:
echo    - Frontend: http://localhost:5173
echo    - Backend API: http://localhost:5000
echo    - Health check: http://localhost:5000/health
echo.
echo 🧪 To test the system:
echo    - Seed database: cd server ^&^& npm run seed
echo    - Simulate a call: curl -X POST http://localhost:5000/api/ai/call -H "Content-Type: application/json" -d "{\"message\": \"What are your salon hours?\", \"customerId\": \"customer123\"}"
echo.
echo 📚 For more information, see README.md
pause
