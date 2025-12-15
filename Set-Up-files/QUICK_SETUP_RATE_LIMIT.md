# Quick Setup - Rate Limiting

## For Docker Setup (3 Steps)

### Step 1: Add Environment Variables to docker-compose.yml

Add these two lines under the `backend` service environment section (after line 32):

```yaml
- MAX_LOGIN_ATTEMPTS=3
- LOGIN_LOCKOUT_MINUTES=1
```

### Step 2: Choose Your Setup Method

#### Option A: Fresh Database (Easiest)
```bash
# Stop containers
docker-compose down

# Remove database volume (WARNING: Deletes all data!)
docker volume rm teamawesome.fun_t4_pgdata

# Rebuild and start everything
docker-compose up --build
```

#### Option B: Keep Existing Data
```bash
# Run migration on existing database
docker exec -i postgres psql -U postgres -d testdb < backend/db/login_attempts_schema.sql

# Restart backend only
docker-compose restart backend
```

### Step 3: Test It!
Go to http://localhost:5173/login and try wrong password 3 times.

## Change to 30 Minutes Later

When ready for production, just change in docker-compose.yml:
```yaml
- LOGIN_LOCKOUT_MINUTES=30
```

Then:
```bash
docker-compose restart backend
```

Done! 🎉
