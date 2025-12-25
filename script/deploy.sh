#!/bin/bash

# Deployment script for Student Complaint Resolution System

set -e  # Exit on error

echo "🚀 Starting deployment of Student Complaint System..."

# Configuration
APP_NAME="student-complaint-system"
BACKEND_DIR="./backend"
FRONTEND_DIR="./frontend"
DEPLOY_DIR="/var/www/$APP_NAME"
DB_NAME="student_complaint_db"
DB_USER="postgres"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Step 1: Checking prerequisites...${NC}"

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo -e "${RED}PostgreSQL is not installed. Please install it first.${NC}"
    exit 1
fi

# Check if Java is installed
if ! command -v java &> /dev/null; then
    echo -e "${RED}Java is not installed. Please install Java 11 or higher.${NC}"
    exit 1
fi

# Check if Maven is installed
if ! command -v mvn &> /dev/null; then
    echo -e "${RED}Maven is not installed. Please install Maven.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Prerequisites check passed${NC}"

echo -e "${YELLOW}Step 2: Setting up database...${NC}"

# Create database if it doesn't exist
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME;" 2>/dev/null || true

# Run database setup
if [ -f "./database/setup.sql" ]; then
    echo "Running database setup..."
    sudo -u postgres psql -d $DB_NAME -f ./database/setup.sql
fi

if [ -f "./database/seed_data.sql" ]; then
    echo "Seeding initial data..."
    sudo -u postgres psql -d $DB_NAME -f ./database/seed_data.sql
fi

echo -e "${GREEN}✓ Database setup completed${NC}"

echo -e "${YELLOW}Step 3: Building backend...${NC}"

cd $BACKEND_DIR

# Clean and build the project
echo "Cleaning previous builds..."
mvn clean

echo "Building backend..."
mvn package -DskipTests

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backend build successful${NC}"
else
    echo -e "${RED}✗ Backend build failed${NC}"
    exit 1
fi

cd ..

echo -e "${YELLOW}Step 4: Preparing deployment directory...${NC}"

# Create deployment directory
sudo mkdir -p $DEPLOY_DIR/{backend,frontend,logs,backups}
sudo chown -R $USER:$USER $DEPLOY_DIR

# Copy backend JAR
cp $BACKEND_DIR/target/*.jar $DEPLOY_DIR/backend/

# Copy frontend files
cp -r $FRONTEND_DIR/* $DEPLOY_DIR/frontend/

# Copy configuration files
cp -r ./database $DEPLOY_DIR/
cp ./scripts/*.sh $DEPLOY_DIR/
chmod +x $DEPLOY_DIR/*.sh

echo -e "${GREEN}✓ Files copied to deployment directory${NC}"

echo -e "${YELLOW}Step 5: Creating systemd service...${NC}"

# Create systemd service file
SERVICE_FILE="/etc/systemd/system/$APP_NAME.service"

sudo tee $SERVICE_FILE > /dev/null << EOF
[Unit]
Description=AIU Student Complaint System
After=network.target postgresql.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$DEPLOY_DIR/backend
ExecStart=/usr/bin/java -jar $DEPLOY_DIR/backend/*.jar
Environment="SPRING_PROFILES_ACTIVE=production"
Environment="SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/$DB_NAME"
Environment="SPRING_DATASOURCE_USERNAME=$DB_USER"
Environment="SPRING_DATASOURCE_PASSWORD=your_password_here"
Restart=always
RestartSec=10
StandardOutput=append:$DEPLOY_DIR/logs/app.log
StandardError=append:$DEPLOY_DIR/logs/error.log

[Install]
WantedBy=multi-user.target
EOF

echo -e "${GREEN}✓ Systemd service created${NC}"

echo -e "${YELLOW}Step 6: Setting up Nginx (optional)...${NC}"

read -p "Do you want to set up Nginx as reverse proxy? (y/n): " setup_nginx

if [ "$setup_nginx" = "y" ]; then
    # Check if Nginx is installed
    if ! command -v nginx &> /dev/null; then
        echo "Installing Nginx..."
        sudo apt-get update
        sudo apt-get install -y nginx
    fi

    # Create Nginx configuration
    NGINX_CONF="/etc/nginx/sites-available/$APP_NAME"

    sudo tee $NGINX_CONF > /dev/null << EOF
server {
    listen 80;
    server_name complaint.alatoo.edu.kg;

    # Frontend static files
    location / {
        root $DEPLOY_DIR/frontend;
        index index.html;
        try_files \$uri \$uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:8080;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;

        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # Static files
    location /static {
        alias $DEPLOY_DIR/frontend/assets;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
EOF

    # Enable the site
    sudo ln -sf $NGINX_CONF /etc/nginx/sites-enabled/

    # Test Nginx configuration
    sudo nginx -t

    if [ $? -eq 0 ]; then
        echo "Reloading Nginx..."
        sudo systemctl reload nginx
        echo -e "${GREEN}✓ Nginx configuration successful${NC}"
    else
        echo -e "${RED}✗ Nginx configuration test failed${NC}"
    fi
fi

echo -e "${YELLOW}Step 7: Starting the application...${NC}"

# Reload systemd
sudo systemctl daemon-reload

# Enable and start the service
sudo systemctl enable $APP_NAME.service
sudo systemctl start $APP_NAME.service

# Check service status
sleep 3
systemctl status $APP_NAME.service --no-pager

echo -e "${GREEN}✓ Application started${NC}"

echo -e "${YELLOW}Step 8: Setting up cron jobs...${NC}"

# Add backup cron job
(crontab -l 2>/dev/null; echo "0 2 * * * $DEPLOY_DIR/backup_script.sh") | crontab -

# Add statistics refresh cron job
(crontab -l 2>/dev/null; echo "0 0 * * * psql -U $DB_USER -d $DB_NAME -c 'SELECT refresh_dashboard_statistics();'") | crontab -

echo -e "${GREEN}✓ Cron jobs set up${NC}"

echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo ""
echo "Application URLs:"
echo "- Frontend: http://complaint.alatoo.edu.kg"
echo "- Backend API: http://complaint.alatoo.edu.kg/api"
echo "- Local backend: http://localhost:8080/api"
echo ""
echo "Management commands:"
echo "- View logs: sudo journalctl -u $APP_NAME -f"
echo "- Restart: sudo systemctl restart $APP_NAME"
echo "- Stop: sudo systemctl stop $APP_NAME"
echo "- Status: sudo systemctl status $APP_NAME"
echo ""
echo "Next steps:"
echo "1. Update database password in $SERVICE_FILE"
echo "2. Configure SSL certificate for production"
echo "3. Set up monitoring and alerts"
echo "4. Test the complete system workflow"