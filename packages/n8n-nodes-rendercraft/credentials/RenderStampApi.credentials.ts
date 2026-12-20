/**
 * RenderStamp API credential.
 *
 * Stores the API base URL and an rc_live_ API key. Every request made by the
 * RenderStamp node is authenticated with "Authorization: Bearer <key>"
 * (the API never accepts keys in query strings). The credential test calls
 * GET /v1/usage, which needs no extra scope and costs no credits.
 */
import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from 'n8n-workflow';

export class RenderStampApi implements ICredentialType {
	name = 'renderStampApi';

	displayName = 'RenderStamp API';

	documentationUrl = 'https://renderstamp.com/integrations/n8n';

	icon = 'file:../nodes/RenderStamp/renderstamp.svg' as const;

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'e.g. rc_live_...',
			description: 'Create a key in the RenderStamp Studio under API Keys. The free plan includes 50 credits per month.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			required: true,
			default: 'https://renderstamp.com',
			placeholder: 'e.g. https://renderstamp.com',
			description: 'Root URL of the RenderStamp deployment, without a trailing slash or /v1',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/v1/usage',
			method: 'GET',
		},
	};
}
