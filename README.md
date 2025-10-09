# OliLab - Science Laboratory Management System

OliLab is a modern, comprehensive, and feature-rich web application designed to streamline the management of a science laboratory. It provides a robust platform for tracking inventory, managing user accounts, and logging all borrowing and returning activities, ensuring accountability and operational efficiency. The system is built with role-based access for both administrators (lab managers, teachers) and members (students).

## ✨ Key Features

### 👤 User & Authentication System
- **Role-Based Access Control:** Differentiates between `Admin` and `Member` roles, granting access to specific features based on user permissions.
- **Secure Authentication:** A complete login, sign-up, and logout flow.
- **Admin User Approval:** New user sign-ups enter a "Pending" state and must be manually approved by an administrator before they can access the system, enhancing security.
- **Admin User Management:** A comprehensive dashboard for admins to approve, deny, deactivate, and reactivate user accounts.
- **Bulk User Import (via CSV/Excel):** Admins can import multiple users at once from a CSV or Excel file. The importer features a powerful **dynamic column mapping** step, allowing you to map your spreadsheet columns (e.g., 'Student Name') to the required OliLab fields (e.g., 'Full Name').
- **Profile Management:** Users can view and update their personal information.
- **Simulated Email Notifications:** Key actions like logins, profile updates, and new user registrations trigger simulated email alerts.

### 🔬 Inventory Management & Borrowing
- **Comprehensive Item Tracking:** Add, edit, and delete inventory items, specifying name, category, and total quantity.
- **Real-time Availability:** A clear, color-coded progress bar shows the available vs. total quantity for each item.
- **Admin Approval Workflow:** Members request to borrow items. Admins can approve or deny requests from a dedicated dashboard.
- **Transparent Decisions:** Admins are **required** to provide a reason when denying a borrow request and can optionally add a note when approving, which is visible to the member.
- **Smart Constraints:** The system prevents deleting items that are currently on loan.
- **QR Code Generation:** Admins can generate, download, and print unique QR codes for each inventory item.

### 📱 Scan & Find (QR Code Integration)
- **Camera-Based QR Scanner:** Utilizes the device's camera to scan QR codes for quick and easy item identification.
- **Manual Search Fallback:** Users can manually search for items by name or ID.
- **Direct Borrow Requests:** Users can request to borrow items directly from the search results page.

### 📈 Logging & Reporting
- **Borrow Request Management (Admin):** A dedicated dashboard for admins to manage pending requests, view all items currently on loan, and process returns.
- **Immutable Transaction Log (Admin):** A central log records every approved `BORROW` and `RETURN` action.
- **Personal Borrowing History (Member):** Members can view a complete history and current status (`Pending`, `On Loan`, `Denied`, `Returned`) of all their borrow requests, including any admin notes.
- **Data Export:** Admins can export inventory, user lists, and transaction logs to CSV files.
- **Print-Friendly:** All major pages are optimized for printing.

### 🤖 AI-Powered Intelligence (with Google Gemini)
- **Automated Inventory Reports:** Admins can generate a concise, AI-powered summary of the lab's status, including low stock alerts and activity trends.
- **AI-Powered Help Guide:** A floating "Ask Help" button opens a conversational AI assistant. It provides users with instant, context-aware guidance on how to use the application's features based on the page they are currently viewing.

### 💡 Item Suggestions
- **User-Driven Inventory Growth:** Members can suggest new items for the lab, providing a name, category, and justification.
- **Admin Approval Workflow:** Administrators have a dashboard to review, approve, or deny user suggestions. Approving adds the new item to the inventory.
- **Denial with Reason:** Admins must provide a reason when denying a suggestion, providing transparent feedback to the member.

## 🛠️ Technology Stack

- **Frontend Framework:** React with TypeScript
- **Styling:** Tailwind CSS
- **State Management:** React Context API
- **Routing:** React Router
- **AI Integration:** Google Gemini API (`@google/genai`)
- **QR Code Handling:** `html5-qrcode` (scanning), `qrcode` (generation).
- **Data Parsing:** `xlsx` (for CSV and Excel files)
- **Data Visualization:** Recharts
- **Build/Dependencies:** The project uses an `importmap` in `index.html` to manage ES module dependencies directly in the browser.

## 🚀 Getting Started (Frontend)

This project is designed to run directly in a browser that supports ES modules.

1.  **Environment Variable:**
    - The application requires a Google Gemini API key for its AI features.
    - This key must be available as an environment variable named `API_KEY`. The application is coded to read `process.env.API_KEY`.

2.  **Running the Application:**
    - Serve the project files (e.g., `index.html`, `index.tsx`) using a local web server.
    - The `index.html` file uses an `importmap` to handle module resolution, so no bundling is required for development.

## 📦 Backend Setup & Deployment (Express.js on Render)

To make OliLab a fully persistent application, a backend is required. Here’s how to set up and deploy a suitable Express.js backend on [Render.com](https://render.com/).

### 1. Local Project Setup

First, create a new Node.js project for the backend in a **separate directory** from the frontend code.

```bash
# Create a new folder for the backend and navigate into it
mkdir olilab-backend
cd olilab-backend

# Initialize a Node.js project
npm init -y

# Install necessary packages
npm install express cors dotenv
```

Create a file named `index.js` and add the following basic server code:

```javascript
// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 8080;

// IMPORTANT: Configure CORS to only allow your frontend's domain in production
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

// Test route
app.get('/', (req, res) => {
  res.send('OliLab Backend is running!');
});

// TODO: Add API routes for items, users, logs, etc.

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
```

### 2. Prepare for Deployment

Render deploys directly from a Git repository.

1.  **Create a `.gitignore` file** to exclude `node_modules` and `.env` files.
    ```
    node_modules
    .env
    ```
2.  **Add a `start` script** to your `package.json`:
    ```json
    "scripts": {
      "start": "node index.js"
    }
    ```
3.  **Initialize a Git repository** and push your code to GitHub, GitLab, or Bitbucket.

### 3. Deploy to Render

1.  Sign in to Render and navigate to your Dashboard.
2.  Click **New +** > **Web Service**.
3.  Connect your Git repository containing the backend code.
4.  Configure the settings:
    - **Name:** `olilab-api` (or your preferred name)
    - **Region:** Choose a region near you.
    - **Branch:** `main`
    - **Build Command:** `npm install`
    - **Start Command:** `npm start`
    - **Instance Type:** Select the **Free** tier for development.
5.  Click **Create Web Service**. Render will automatically build and deploy your application.

### 4. Configure Environment Variables

For security, your API keys and other secrets must not be stored in your code.

1.  In your Render service dashboard, go to the **Environment** tab.
2.  Add the following Environment Variables:
    - **`API_KEY`**: Your Google Gemini API key.
    - **`DATABASE_URL`**: The connection string for your database (e.g., from a Render PostgreSQL instance).
    - **`FRONTEND_URL`**: The URL of your deployed frontend application (e.g., `https://olilab.onrender.com`). This is crucial for securing CORS.
3.  Adding these variables will automatically trigger a new deploy with the updated environment.

### 5. Connect Frontend to Backend

Finally, update your frontend application to make API calls to your newly deployed backend. Replace the local state management logic with `fetch` requests to your Render URL (e.g., `https://olilab-api.onrender.com/api/items`).