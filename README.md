# Hotel Engineering Stocks Management System

A production-ready full-stack web application for managing hotel engineering stocks, inventory, deliveries, and asset tracking.

## 🎯 Features

- **Dashboard**: Real-time stock monitoring with trend charts, low stock alerts, and delivery history
- **Inventory Management**: Add, edit, and search inventory items with categories
- **Order Requests**: Create and track purchase orders with delivery status
- **Deliveries**: Record and manage supplier deliveries with remarks
- **Asset Management**: Track borrowed assets with return dates
- **Stock Log**: Complete transaction history with filtering
- **Responsive Design**: Desktop, tablet, and mobile support
- **Real-time Charts**: Stock trends, delivery patterns, and inventory insights

## 🏗️ Technology Stack

### Frontend
- **React 18** with Vite for fast development
- **Tailwind CSS** for modern styling
- **Recharts** for data visualization
- **Lucide React** for icons
- **Axios** for API communication
- **React Hot Toast** for notifications

### Backend
- **Node.js** with Express.js
- **Prisma ORM** for database management
- **PostgreSQL** for data persistence
- **CORS** enabled for secure cross-origin requests

## 📋 Prerequisites

Before you begin, ensure you have installed:
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn package manager

## 🚀 Quick Start

### 1. Clone and Setup

```bash
# Navigate to the project directory
cd hotel-engineering-system

# Copy environment file
cp .env.example .env
```

### 2. Configure Database

Edit `.env` and update the `DATABASE_URL`:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/hotel_engineering_db"
```

Create the PostgreSQL database:
```bash
createdb hotel_engineering_db
```

### 3. Install Dependencies

```bash
# Install all dependencies (root, client, and server)
npm install
```

### 4. Setup Prisma

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed sample data
npm run prisma:seed
```

### 5. Run the Application

```bash
# Start both frontend and backend concurrently
npm run dev
```

This will start:
- **Backend**: http://localhost:5000
- **Frontend**: http://localhost:5173

## 📂 Project Structure

```
hotel-engineering-system/
├── client/                          # React Frontend
│   ├── src/
│   │   ├── components/             # Reusable UI components
│   │   │   ├── Modal.jsx
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Select.jsx
│   │   │   ├── Table.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── BottomNavigation.jsx
│   │   ├── pages/                  # Page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Inventory.jsx
│   │   │   ├── OrderRequest.jsx
│   │   │   ├── Delivery.jsx
│   │   │   ├── Assets.jsx
│   │   │   └── StockLog.jsx
│   │   ├── api/
│   │   │   └── client.js          # API client with Axios
│   │   ├── hooks/
│   │   │   └── useAsync.js        # Custom async hook
│   │   ├── App.jsx                # Main app component
│   │   ├── main.jsx               # Entry point
│   │   └── index.css              # Global styles
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
│
├── server/                          # Express Backend
│   ├── src/
│   │   ├── controllers/            # Business logic
│   │   │   ├── inventory.js
│   │   │   ├── transaction.js
│   │   │   ├── orderRequest.js
│   │   │   ├── delivery.js
│   │   │   ├── assetBorrowed.js
│   │   │   └── dashboard.js
│   │   ├── routes/                 # API routes
│   │   │   ├── inventory.js
│   │   │   ├── transaction.js
│   │   │   ├── orderRequest.js
│   │   │   ├── delivery.js
│   │   │   ├── assetBorrowed.js
│   │   │   └── dashboard.js
│   │   └── index.js               # Express server setup
│   └── package.json
│
├── prisma/
│   ├── schema.prisma              # Database schema
│   └── seed.js                    # Sample data seeder
│
├── package.json                   # Root package configuration
├── .env.example                   # Environment variables template
└── README.md                      # This file
```

## 🗄️ Database Schema

### InventoryItem
- `id` (UUID): Primary key
- `itemCode` (String): Unique item identifier
- `itemName` (String): Item name
- `category` (String): Category (Electro Mech, AC Tech, etc.)
- `actualQuantity` (Int): Current stock quantity
- `reorderLevel` (Int): Minimum stock level
- `photoUrl` (String): Optional image URL
- `createdAt`, `updatedAt`: Timestamps

### Transaction
- `id` (UUID): Primary key
- `itemId` (Foreign Key): Reference to InventoryItem
- `type` (String): IN or OUT
- `quantity` (Int): Transaction quantity
- `date` (DateTime): Transaction date
- `remarks` (String): Optional remarks
- `requestedBy` (String): User who requested the transaction

### OrderRequest
- `id` (UUID): Primary key
- `itemId` (Foreign Key): Reference to InventoryItem
- `quantityRequested` (Int): Requested quantity
- `quantityDelivered` (Int): Delivered quantity
- `status` (String): Pending, Partial, or Completed
- `dateRequested` (DateTime): Request date

### Delivery
- `id` (UUID): Primary key
- `itemId` (Foreign Key): Reference to InventoryItem
- `quantityDelivered` (Int): Delivered quantity
- `date` (DateTime): Delivery date
- `supplierRemarks` (String): Optional supplier remarks

### AssetBorrowed
- `id` (UUID): Primary key
- `itemCode` (String): Item code
- `itemName` (String): Item name
- `quantity` (Int): Borrowed quantity
- `dateBorrowed` (DateTime): Borrow date
- `dateReturned` (DateTime): Return date (if returned)
- `timeBorrowed` (String): Time borrowed (HH:MM)
- `timeReturned` (String): Time returned (if returned)
- `borrowerName` (String): Person who borrowed
- `departmentName` (String): Department
- `returnedStatus` (String): Pending or Returned

## 🔌 API Endpoints

### Inventory
- `GET /api/inventory` - Get all items
- `POST /api/inventory` - Create item
- `GET /api/inventory/:id` - Get item by ID
- `PUT /api/inventory/:id` - Update item
- `DELETE /api/inventory/:id` - Delete item
- `GET /api/inventory/low-stock/list` - Get low stock items

### Transactions
- `GET /api/transactions` - Get all transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Get transaction
- `PUT /api/transactions/:id` - Update transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/range/date-range` - Get by date range

### Order Requests
- `GET /api/order-requests` - Get all orders
- `POST /api/order-requests` - Create order
- `GET /api/order-requests/:id` - Get order
- `PUT /api/order-requests/:id` - Update order
- `DELETE /api/order-requests/:id` - Delete order
- `POST /api/order-requests/:id/deliver` - Record delivery

### Deliveries
- `GET /api/deliveries` - Get all deliveries
- `GET /api/deliveries/:id` - Get delivery
- `PUT /api/deliveries/:id` - Update delivery
- `DELETE /api/deliveries/:id` - Delete delivery
- `GET /api/deliveries/range/date-range` - Get by date range
- `GET /api/deliveries/recent/list` - Get recent deliveries

### Assets Borrowed
- `GET /api/assets-borrowed` - Get all assets
- `POST /api/assets-borrowed` - Create asset borrow
- `GET /api/assets-borrowed/:id` - Get asset
- `PUT /api/assets-borrowed/:id` - Update asset
- `DELETE /api/assets-borrowed/:id` - Delete asset
- `POST /api/assets-borrowed/:id/return` - Return asset
- `GET /api/assets-borrowed/pending/list` - Get pending assets

### Dashboard
- `GET /api/dashboard` - Get dashboard data
- `GET /api/dashboard/stock-trend` - Get stock trend

## 🎨 Pages Overview

### Dashboard
- Summary cards (Total Items, Low Stock, Out of Stock)
- Stock trend chart (last 15 days)
- Top 10 highest stocked items
- Low stock alert table with color coding
- Delivery history
- Recent stock log

### Inventory
- Add new inventory items with categories
- Search and filter by category
- Sort by name, quantity, or code
- Quick transaction entry (IN/OUT)
- Order request creation
- Real-time quantity tracking

### Order Requests
- Create purchase orders
- Track delivery status (Pending, Partial, Completed)
- Record partial and full deliveries
- Update inventory automatically
- Filter by status

### Deliveries
- View all supplier deliveries
- Search and highlight results
- Edit delivery details
- Add supplier remarks
- Delete delivery records

### Asset Management
- Borrow assets with time tracking
- Return assets with return date/time
- Track pending vs returned items
- Search by item or borrower
- Department tracking

### Stock Log
- View all transactions (IN/OUT)
- Edit transaction remarks
- Delete transactions
- Filter by type
- Search functionality

## 🔄 Core Business Logic

### Item IN (Delivery)
1. User creates an Order Request
2. When delivery arrives, user records quantity delivered
3. System automatically:
   - Creates Delivery record
   - Creates Transaction (IN)
   - Updates Inventory quantity
   - Updates OrderRequest status (Pending → Partial → Completed)

### Item OUT (Dispatch)
1. User creates Transaction (OUT)
2. System automatically:
   - Decreases Inventory quantity
   - Creates Transaction record

### Asset Borrowing
1. User records asset borrow with time
2. On return, user confirms return date/time
3. System updates borrowing status

## 🎯 Responsive Design

- **Desktop (≥1024px)**: Fixed sidebar navigation
- **Tablet (768px-1023px)**: Responsive sidebar
- **Mobile (<768px)**: Bottom navigation bar, no sidebar
- All pages are fully responsive with mobile-optimized tables

## 🚨 Error Handling

- Toast notifications for all actions
- Input validation on forms
- Duplicate prevention for item codes and names
- Transaction error logging
- Graceful API error handling

## 📊 Sample Data

The `seed.js` file includes:
- 10 inventory items across all categories
- 5 sample transactions
- 8 sample deliveries
- 5 sample order requests
- 6 sample asset borrowing records

Run `npm run prisma:seed` to populate sample data.

## 🔐 Security Features

- CORS enabled for frontend communication
- Environment variables for sensitive data
- Input validation on all endpoints
- SQL injection prevention via Prisma
- XSS prevention through React

## 🚀 Production Build

```bash
# Build frontend
cd client && npm run build

# Build backend (Node.js doesn't require build)
# Deploy the dist/ folder and server/ folder to production
```

## 📝 Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/hotel_engineering_db"

# Server
NODE_ENV=development
PORT=5000
```

## 🐛 Troubleshooting

### Database Connection Error
```bash
# Verify PostgreSQL is running
# Check DATABASE_URL in .env
# Create database: createdb hotel_engineering_db
```

### Port Already in Use
```bash
# Change PORT in .env (default: 5000)
# Or kill process using the port
```

### Prisma Migration Issues
```bash
# Reset database (careful!)
npx prisma migrate reset

# Regenerate client
npm run prisma:generate
```

## 📞 Support

For issues or questions:
1. Check the project structure
2. Verify environment variables
3. Ensure database is running
4. Check API endpoints in browser console

## 📄 License

This project is proprietary software for Hotel Engineering Management.

## 🎉 Features Checklist

- [x] Fully responsive layout (desktop, tablet, mobile)
- [x] Dashboard with charts and alerts
- [x] Inventory management with CRUD operations
- [x] Order request tracking
- [x] Delivery management
- [x] Asset borrowing system
- [x] Stock log and transaction history
- [x] Low stock alerts with color coding
- [x] Real-time data updates
- [x] Sample seed data
- [x] Production-ready code
- [x] Error handling and validation
- [x] Toast notifications
- [x] Modal forms
- [x] Search and filter functionality
- [x] Comprehensive API documentation

---

**Created**: February 2026  
**Version**: 1.0.0  
**Status**: Production Ready
