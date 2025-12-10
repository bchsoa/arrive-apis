# Port assignment for this appservice
# Appservices use ports in the 3000-3099 range
# Current assignments: arrive=3000, auth=3001
# Set this to the next available port number
PORT=3002
DOCUSIGN_BAA_TEMPLATE_ID=1

# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=hsoa_db
DATABASE_SCHEMA=auth
DATABASE_USER=admin
DATABASE_PASSWORD=admin
DATABASE_SSL=false
DATABASE_SYNCHRONIZE=false
DATABASE_LOGGING=false

# Cognito Configuration
COGNITO_USER_POOL_ID=us-east-1_My3Bhs1Oa
COGNITO_APP_CLIENT_ID=5kqcsouepncgsp05gihsdscosi
COGNITO_REGION=us-east-1
