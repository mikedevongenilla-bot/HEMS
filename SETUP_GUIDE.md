# 🚀 Hotel Engineering Stocks Management System - Setup Guide

## Quick Setup (5 Minutes)

### Step 1: Prerequisites
```bash
# Check Node.js version (should be v16+)
node --version

# Check PostgreSQL is installed and running
psql --version
```

### Step 2: Database Setup
```bash
# Create database
createdb hotel_engineering_db

# Create .env file
copy .env.example .env
# Edit .env and update DATABASE_URL if needed
```

### Step 3: Install & Run
```bash
# Install dependencies
npm install

# Setup Prisma and load sample data
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed

# Start the application
npm run dev
```

**Access the application:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

---

## Detailed Step-by-Step Setup

### Prerequisites Installation

#### Windows
1. **Node.js**: Download from https://nodejs.org/ (LTS recommended)
2. **PostgreSQL**: Download from https://www.postgresql.org/download/windows/
3. During PostgreSQL installation, remember the password for `postgres` user

#### macOS
```bash
# Using Homebrew
brew install node
brew install postgresql
```

#### Linux (Ubuntu)
```bash
sudo apt update
sudo apt install nodejs npm postgresql postgresql-contrib
```

### Initial Setup

1. **Navigate to project directory:**
```bash
cd hotel-engineering-system
```

2. **Create environment file:**
```bash
# Copy template
cp .env.example .env

# Edit .env file with your database credentials
# DATABASE_URL="postgresql://postgres:your_password@localhost:5432/hotel_engineering_db"
```

3. **Create PostgreSQL database:**
```bash
# Using psql
psql -U postgres -c "CREATE DATABASE hotel_engineering_db;"

# Or using createdb
createdb -U postgres hotel_engineering_db
```

### Installation

1. **Install all dependencies:**
```bash
npm install
```

This installs dependencies for:
- Root project
- `/client` directory (React + Vite)
- `/server` directory (Express + Prisma)

2. **Generate Prisma Client:**
```bash
npm run prisma:generate
```

3. **Run database migrations:**
```bash
npm run prisma:migrate
```

4. **Seed sample data (optional but recommended):**
```bash
npm run prisma:seed
```

### Running the Application

**Development Mode (Both Frontend & Backend):**
```bash
npm run dev
```

**Production Build:**
```bash
npm run build
```

**Run only backend:**
```bash
npm run dev --workspace=server
```

**Run only frontend:**
```bash
npm run dev --workspace=client
```

---

## 🎯 Accessing the Application

After running `npm run dev`:

1. **Frontend**: Open http://localhost:5173 in your browser
2. **API Health Check**: http://localhost:5000/api/health

### Default Test Data

The seed script creates:
- 10 inventory items
- Sample transactions
- Sample deliveries
- Sample order requests
- Sample asset borrowing records

You can immediately start testing with this data.

---

## 📋 First Steps in the Application

1. **Dashboard**: View overview of all stocks, trends, and alerts
2. **Inventory**: Add new items or explore existing inventory
3. **Order Requests**: Create orders for low-stock items
4. **Deliveries**: Record incoming deliveries
5. **Assets**: Track borrowed equipment
6. **Stock Log**: View all transaction history

---

## 🔧 Common Operations

### Add Inventory Item
1. Go to Inventory page
2. Click "Add Item" button
3. Fill in: Code, Name, Category, Quantity, Reorder Level
4. Click "Add Item"

### Create Order Request
1. Go to Order Requests page OR use quick button in Inventory
2. Select item and enter quantity
3. System tracks status: Pending → Partial → Completed

### Record Delivery
1. Go to Order Requests
2. Find order and click "Deliver"
3. Enter quantity delivered
4. Stock updates automatically

### Borrow Asset
1. Go to Assets page
2. Click "Borrow Asset"
3. Enter item details and borrower info
4. Click "Record Borrow"

### Return Asset
1. Go to Assets page
2. Find borrowed asset (status: Pending)
3. Click "Return"
4. Enter return time
5. Click "Confirm Return"

---

## 🐛 Troubleshooting

### Error: "connect ECONNREFUSED 127.0.0.1:5432"
**Solution**: PostgreSQL is not running
```bash
# Windows - Start PostgreSQL service
# macOS
brew services start postgresql

# Linux
sudo service postgresql start
```

### Error: "database hotel_engineering_db does not exist"
**Solution**: Create the database
```bash
createdb hotel_engineering_db
```

### Error: "Cannot find module '@prisma/client'"
**Solution**: Regenerate Prisma client
```bash
npm run prisma:generate
```

### Port 5173 or 5000 already in use
**Solution**: Kill the process or change port
```bash
# Change in server/.env and client/vite.config.js
# Or kill the process (find PID first)
lsof -i :5000
kill -9 <PID>
```

### Modules not installing
**Solution**: Clear cache and reinstall
```bash
# Windows
rmdir /s /q node_modules
del package-lock.json
npm install

# macOS/Linux
rm -rf node_modules
rm package-lock.json
npm install
```

---

## 📊 Database Schema Overview

### Core Tables
- **InventoryItem**: All stock items with quantities
- **Transaction**: IN/OUT transactions for stock movement
- **OrderRequest**: Purchase orders with delivery tracking
- **Delivery**: Supplier delivery records
- **AssetBorrowed**: Equipment borrowing tracking

All tables have proper relationships and cascading deletes configured.

---

## 🚨 Important Notes

1. **Always create .env file before running**
2. **Ensure PostgreSQL is running**
3. **Run migrations before accessing the app**
4. **Seed data is optional but helpful for testing**
5. **Don't commit .env file to git** (use .env.example)

---

## 📞 Need Help?

1. Check that all prerequisites are installed
2. Verify DATABASE_URL in .env file
3. Ensure PostgreSQL service is running
4. Check Node.js version compatibility
5. Try clearing node_modules and reinstalling

---

## ✅ Verification Checklist

- [ ] Node.js installed (v16+)
- [ ] PostgreSQL installed and running
- [ ] .env file created with DATABASE_URL
- [ ] Database created: `hotel_engineering_db`
- [ ] Dependencies installed: `npm install`
- [ ] Prisma client generated: `npm run prisma:generate`
- [ ] Migrations run: `npm run prisma:migrate`
- [ ] Sample data seeded: `npm run prisma:seed`
- [ ] Application running: `npm run dev`
- [ ] Frontend accessible: http://localhost:5173
- [ ] Backend responding: http://localhost:5000/api/health

---

## 🎉 You're Ready!

Your Hotel Engineering Stocks Management System is now ready to use. Start by exploring the dashboard to view the sample data!

**Happy Managing! 🚀**
