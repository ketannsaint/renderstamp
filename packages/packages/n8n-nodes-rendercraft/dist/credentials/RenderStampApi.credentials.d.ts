import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';
export declare class RenderStampApi implements ICredentialType {
    name: string;
    displayName: string;
    documentationUrl: string;
    icon: "file:../nodes/RenderStamp/renderstamp.svg";
    properties: INodeProperties[];
    authenticate: IAuthenticateGeneric;
    test: ICredentialTestRequest;
}
