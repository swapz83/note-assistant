# Note Assistant

A modern note-taking application with AI capabilities, built with Node.js, PostgreSQL, and React.

## Features

- 🔐 **Secure Authentication** - JWT-based user registration and login
- 📝 **Note Management** - Create, edit, delete, and organize notes
- 🔒 **User Isolation** - Each user's notes are private and secure
- 💾 **Auto-save** - Notes are automatically saved every 30 seconds
- 🤖 **AI-Powered Search** - Vector-based semantic search using pgVector
- 📊 **Smart Recommendations** - AI-powered note recommendations
- ✅ **Action Item Detection** - Automatic extraction of tasks from notes
- 🔗 **Microsoft To-Do Integration** - Sync action items with Microsoft To-Do
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile
- 🚀 **Modern Stack** - Node.js, PostgreSQL with pgVector, React, and Express

## Tech Stack

### Backend
- **Node.js** with Express.js
- **PostgreSQL** database with **pgVector** extension
- **Knex.js** for database migrations and queries
- **JWT** for authentication
- **bcrypt** for password hashing
- **Helmet** for security headers
- **CORS** for cross-origin requests
- **pgVector** for vector similarity search

### Frontend
- **React 18** with functional components
- **React Router** for navigation
- **Axios** for API calls
- **CSS3** for styling

## Project Structure

```
note-assistant/
├── controllers/           # API controllers
│   ├── authController.js  # Authentication logic
│   ├── notesController.js # Notes CRUD operations
│   └── actionItemsController.js # Action items and Microsoft To-Do integration
├── services/              # Business logic services
│   ├── vectorService.js   # pgVector operations
│   ├── actionItemService.js # Action item detection and management
│   └── microsoftTodoService.js # Microsoft To-Do API integration
├── migrations/            # Database migrations
│   ├── 20250810_create_notes_table.js
│   ├── 20250810_create_user_table.js
│   ├── 20250810_update_notes_table.js
│   ├── 20250817_enable_pgvector.js
│   ├── 20250817_add_vector_columns_to_notes.js
│   ├── 20250817_create_action_items_table.js
│   └── 20250817_create_user_integrations_table.js
├── frontend/              # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
├── app.js                 # Express server
├── knexfile.js           # Database configuration
├── package.json          # Backend dependencies
└── .env                  # Environment variables
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher) with pgVector extension
- npm or yarn
- Docker (optional, for easy PostgreSQL setup)

### 1. Clone the Repository
```bash
git clone https://github.com/swapz83/note-assistant.git
cd note-assistant
```

### 2. Backend Setup

#### Install Dependencies
```bash
npm install
```

#### Configure Environment Variables
Create a `.env` file in the root directory:
```env
# Database Configuration
DB_NAME=note_assistant_dev
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Configuration
PORT=3000
NODE_ENV=development
```

#### Setup Database

**Option 1: Using Docker (Recommended)**
```bash
# Start PostgreSQL with pgVector using Docker Compose
docker-compose up -d

# Wait for the database to be ready
docker-compose logs postgres
```

**Option 2: Manual Installation**
1. Install PostgreSQL with pgVector extension (see `PGVECTOR_SETUP.md` for detailed instructions)
2. Create a database:
```sql
CREATE DATABASE note_assistant_dev;
CREATE EXTENSION vector;
```

#### Run Migrations
```bash
npm run migrate
```

#### Start Backend Server
```bash
npm run dev
# or for production
npm start
```

The API will be available at `http://localhost:3000`

### 3. Frontend Setup

#### Navigate to Frontend Directory
```bash
cd frontend
```

#### Install Dependencies
```bash
npm install
```

#### Start Development Server
```bash
npm start
```

The React app will be available at `http://localhost:3001`

## API Endpoints

### Authentication
- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login user

### Notes (Protected Routes)
- `GET /notes` - Get all notes for authenticated user
- `POST /notes` - Create a new note
- `GET /notes/:id` - Get a specific note
- `PUT /notes/:id` - Update a note
- `DELETE /notes/:id` - Delete a note

### AI-Powered Features (Protected Routes)
- `POST /notes/search` - Semantic search through notes using vector similarity
- `GET /notes/recommendations` - Get AI-powered note recommendations
- `POST /notes/update-embeddings` - Manually trigger embedding updates

### Action Items (Protected Routes)
- `GET /action-items` - Get user's action items
- `POST /action-items/process-note` - Extract action items from specific note
- `PATCH /action-items/:id/complete` - Mark action item as completed

### Microsoft To-Do Integration (Protected Routes)
- `GET /integrations/microsoft/auth-url` - Get OAuth authorization URL
- `GET /integrations/microsoft/callback` - OAuth callback handler
- `GET /integrations/microsoft/status` - Check integration status
- `POST /integrations/microsoft/sync/:id` - Sync specific action item
- `POST /integrations/microsoft/sync-all` - Sync all pending action items
- `DELETE /integrations/microsoft` - Revoke integration

## Database Schema

### Users Table
```sql
CREATE TABLE "user" (
    user_key UUID PRIMARY KEY,
    user_email TEXT UNIQUE NOT NULL,
    password TEXT,
    created_on TIMESTAMP DEFAULT NOW(),
    status TEXT DEFAULT 'active',
    auth_provider TEXT DEFAULT 'local'
);
```

### Notes Table
```sql
CREATE TABLE notes (
    id SERIAL PRIMARY KEY,
    user_key UUID REFERENCES "user"(user_key),
    note_name TEXT,
    note TEXT,
    note_version INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT NOW(),
    -- pgVector columns for AI features
    note_embedding vector(1536),
    note_content_processed TEXT,
    embedding_updated_at TIMESTAMP
);
```

## Development Scripts

### Backend
```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm run migrate    # Run database migrations
npm run migrate:rollback  # Rollback last migration
```

### Frontend
```bash
npm start          # Start development server
npm run build      # Build for production
npm test           # Run tests
```

## Security Features

- **Password Hashing** - bcrypt with salt rounds
- **JWT Authentication** - Secure token-based auth
- **SQL Injection Protection** - Knex.js parameterized queries
- **Security Headers** - Helmet.js middleware
- **CORS Configuration** - Controlled cross-origin requests
- **Input Validation** - Server-side validation
- **User Isolation** - Notes are user-specific

## Future Enhancements

- 🤖 **AI Integration** - AI-powered note suggestions and summaries
- 📊 **Rich Text Editor** - WYSIWYG editor with formatting
- 🏷️ **Tags & Categories** - Organize notes with tags
- 🔍 **Search Functionality** - Full-text search across notes
- 📱 **Mobile App** - React Native mobile application
- 🌙 **Dark Mode** - Theme switching
- 📤 **Export Options** - PDF, Markdown export
- 🔄 **Real-time Sync** - WebSocket-based collaboration

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License.

## Support

If you encounter any issues or have questions, please:
1. Check the existing issues on GitHub
2. Create a new issue with detailed information
3. Contact the maintainers

---

Happy note-taking! 📝✨
