import { Strategy } from 'passport-jwt';
import { ConfigService } from '@hsoa/hsoa-library-config';
import { UserClient } from '@hsoa/hsoa-api-auth';
import { GetUserResponse } from '@hsoa/hsoa-api-auth/dist';
interface CognitoJwtPayload {
    sub: string;
    email: string;
    'cognito:groups'?: string[];
    client_id?: string;
    aud?: string;
    [key: string]: unknown;
}
interface ValidationResponse {
    userId: string;
    email: string;
    roles: string[];
    user: GetUserResponse;
}
declare const JwtStrategy_base: new (...args: [opt: import("passport-jwt").StrategyOptionsWithRequest] | [opt: import("passport-jwt").StrategyOptionsWithoutRequest]) => Strategy & {
    validate(...args: any[]): unknown;
};
export declare class JwtStrategy extends JwtStrategy_base {
    private readonly configService;
    private readonly userClient;
    constructor(configService: ConfigService, userClient: UserClient);
    validate(payload: CognitoJwtPayload): Promise<ValidationResponse>;
}
export {};
