# Port assignment for this microservice
# Microservices use ports in the 3100-3199 range
# Current assignments: brokerage=3100, consumer=3101
# Set this to the next available port number
PORT=3102

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=hsoa_db
DATABASE_SCHEMA=${SERVICE_NAME}  # e.g., brokerage, consumer, documents, messaging
DATABASE_USER=admin
DATABASE_PASSWORD=admin
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=false
DATABASE_LOGGING=false

