#!/bin/bash

# Backup script for Student Complaint System Database

BACKUP_DIR="/backups/student_complaint_db"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/backup_$TIMESTAMP.sql"
LOG_FILE="$BACKUP_DIR/backup_log.txt"

# Database configuration
DB_NAME="student_complaint_db"
DB_USER="postgres"
DB_HOST="localhost"

# Create backup directory if it doesn't exist
mkdir -p $BACKUP_DIR

echo "Starting backup at $(date)" >> $LOG_FILE

# Perform the backup
pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME \
  --format=custom \
  --blobs \
  --verbose \
  --file=$BACKUP_FILE

if [ $? -eq 0 ]; then
    echo "Backup completed successfully: $BACKUP_FILE" >> $LOG_FILE

    # Compress the backup
    gzip $BACKUP_FILE
    echo "Backup compressed: ${BACKUP_FILE}.gz" >> $LOG_FILE

    # Remove backups older than 30 days
    find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete
    echo "Cleaned up old backups" >> $LOG_FILE

    # Log disk usage
    du -h $BACKUP_DIR >> $LOG_FILE
else
    echo "Backup failed at $(date)" >> $LOG_FILE
    exit 1
fi

echo "Backup process completed at $(date)" >> $LOG_FILE
echo "----------------------------------------" >> $LOG_FILE

# Send notification (optional)
# mail -s "Database Backup Completed" admin@alatoo.edu.kg < $LOG_FILE
