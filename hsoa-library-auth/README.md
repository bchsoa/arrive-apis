# hsoa-library-auth

### Generating a valid Token based on current Cognito config.

#### install aws cli 
`brew install awscli`

#### Setup local aws config
Create a `.aws` folder in your home directory. Create two files: `config` and `credentials` in the `.aws` folder.
Put the following in `config`

```
[default]
region=us-east-1
output=json
```

Put the following in `credentials`

```
[<your_pu_id_PowerUserAccess]
aws_access_key_id=<access key id>
aws_secret_access_key=<secret access key>
aws_session_token=<session token>
```
You can copy/paste this info from the AWS access portal by clicking on `Access keys`

Login to aws from the cli which will added session auth info into config for you
`aws login`

#### Generate the SECRET_HASH
`echo -n <COGNITO_USERNAME(UUID)><CLIENT_ID> | openssl sha256 -binary -mac HMAC -macopt key:<CLIENT_SECRET> | base64`
Copy the result

#### Auth against Cognito
```
aws cognito-idp initiate-auth \
    --auth-flow USER_PASSWORD_AUTH \
    --client-id <CLIENT_ID> \
    --auth-parameters USERNAME=<COGNITO_USERNAME(UUID)>,PASSWORD='<PASSWORD>',SECRET_HASH=<SECRET_HASH_FROM_ABOVE>
```
