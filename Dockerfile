# Use a slim Node.js image
FROM node:20-bullseye-slim AS base

# Install necessary system dependencies
RUN apt-get update && apt-get install -y \
    wget \
    tar \
    fontconfig \
    libfontconfig1 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install Tectonic (LaTeX engine) from GitHub releases
# We use the x86_64-unknown-linux-musl binary for maximum compatibility
RUN wget -qO- https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%400.15.0/tectonic-0.15.0-x86_64-unknown-linux-musl.tar.gz | tar -xz -C /usr/local/bin/

# Set working directory
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the application
COPY . .

# Build the Next.js application
RUN npm run build

# Expose the port Next.js runs on
EXPOSE 3000

# Start the application
CMD ["npm", "start"]
