# ---------------------------
# Stage 1: Build the frontend
# ---------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Copy root package files
COPY package.json package-lock.json ./

# Copy frontend package files
COPY frontend/package.json frontend/package-lock.json frontend/

# Install backend (and root dev) deps
RUN npm ci

# Install frontend deps
RUN cd frontend && npm ci

# Copy the rest of the source code
COPY . .

# Build the frontend (Vite -> frontend/dist)
RUN cd frontend && npm run build


# ---------------------------
# Stage 2: Runtime image
# ---------------------------
FROM node:20-alpine

WORKDIR /app

# Copy only production-relevant backend metadata
COPY package.json package-lock.json ./

# Install only production dependencies (no dev deps)
RUN npm ci --omit=dev

# Copy backend server code
COPY --from=builder /app/server.js ./server.js

# Copy built frontend assets into the location expected by server.js
COPY --from=builder /app/frontend/dist ./frontend/dist

# Environment + port
ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

# Start the Node.js server
CMD ["node", "server.js"]
