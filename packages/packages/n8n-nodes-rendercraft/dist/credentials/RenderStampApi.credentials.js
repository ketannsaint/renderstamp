"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenderStampApi = void 0;
class RenderStampApi {
    name = 'renderStampApi';
    displayName = 'RenderStamp API';
    documentationUrl = 'https://renderstamp.com/integrations/n8n';
    icon = 'file:../nodes/RenderStamp/renderstamp.svg';
    properties = [
        {
            displayName: 'API Key',
            name: 'apiKey',
            type: 'string',
            typeOptions: { password: true },
            required: true,
            default: '',
            placeholder: 'rc_live_...',
            description: 'Create a key in the RenderStamp Studio under API Keys. The free plan includes 100 renders per month.',
        },
        {
            displayName: 'Base URL',
            name: 'baseUrl',
            type: 'string',
            required: true,
            default: 'https://renderstamp.com',
            placeholder: 'https://renderstamp.com',
            description: 'Root URL of the RenderStamp deployment, without a trailing slash or /v1',
        },
    ];
    authenticate = {
        type: 'generic',
        properties: {
            headers: {
                Authorization: '=Bearer {{$credentials.apiKey}}',
            },
        },
    };
    test = {
        request: {
            baseURL: '={{$credentials.baseUrl}}',
            url: '/v1/usage',
            method: 'GET',
        },
    };
}
exports.RenderStampApi = RenderStampApi;
