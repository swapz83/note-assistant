# PostgreSQL with pgVector Setup Guide

This guide will help you set up PostgreSQL with the pgVector extension for your Note Assistant app.

## Option 1: Using Docker (Recommended for Development)

### Step 1: Create docker-compose.yml
```yaml
version: '3.8'
services:
  postgres:
    image: pgvector/pgvector:pg15
    environment:
      POSTGRES_DB: note_assistant_dev
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

### Step 2: Start PostgreSQL with pgVector
```bash
docker-compose up -d
```

### Step 3: Verify pgVector is available
```bash
docker exec -it <container_name> psql -U postgres -d note_assistant_dev -c "CREATE EXTENSION vector;"
```

## Option 2: Manual Installation

### For Windows (using chocolatey)
```bash
# Install PostgreSQL
choco install postgresql

# Download and compile pgvector
git clone --branch v0.5.1 https://github.com/pgvector/pgvector.git
cd pgvector
# Follow compilation instructions for Windows
```

### For macOS (using Homebrew)
```bash
# Install PostgreSQL
brew install postgresql

# Install pgvector
brew install pgvector
```

### For Ubuntu/Debian
```bash
# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Install pgvector
sudo apt install postgresql-14-pgvector
# or compile from source
```

## Option 3: Cloud Solutions

### Supabase (Easiest)
1. Create a new Supabase project
2. pgVector comes pre-installed
3. Update your `.env` with Supabase connection details

### AWS RDS with pgVector
1. Create RDS PostgreSQL instance (version 15+)
2. Enable pgvector extension via parameter groups

### Google Cloud SQL
1. Create Cloud SQL PostgreSQL instance
2. Enable pgvector extension

## Verification Steps

After installation, verify pgVector is working:

```sql
-- Connect to your database
psql -U postgres -d note_assistant_dev

-- Create the extension
CREATE EXTENSION vector;

-- Test vector operations
SELECT '[1,2,3]'::vector;
SELECT '[1,2,3]'::vector <-> '[1,2,4]'::vector;
```

## Running the Migrations

Once PostgreSQL with pgVector is set up:

```bash
# Run the pgVector setup migration
npm run migrate

# Verify tables were created
psql -U postgres -d note_assistant_dev -c "\d notes"
```

## Troubleshooting

### Common Issues:

1. **Extension not found**
   - Ensure pgVector is properly installed
   - Check PostgreSQL version compatibility

2. **Permission denied**
   - Ensure user has SUPERUSER privileges to create extensions
   - Or ask your DBA to enable the extension

3. **Docker connection issues**
   - Check if port 5432 is available
   - Verify container is running: `docker ps`

### Test Commands:
```bash
# Test database connection
psql -h localhost -U postgres -d note_assistant_dev -c "SELECT version();"

# Test pgVector
psql -h localhost -U postgres -d note_assistant_dev -c "SELECT '[1,2,3]'::vector;"
```

## Next Steps

After setup is complete:
1. Update your `.env` file with correct database credentials
2. Run migrations: `npm run migrate`
3. Start your application: `npm run dev`
4. Test vector features through the API endpoints
