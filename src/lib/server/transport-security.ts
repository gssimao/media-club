import type { Handle } from '@sveltejs/kit/hooks';

const publicHostname = 'mediaclub.gssimao.com';

// Run before database, session, and form handling. Keep local HTTP development working.
export const transportSecurity: Handle = async ({ event, resolve }) => {
	if (event.url.hostname !== publicHostname) return resolve(event);

	if (event.url.protocol === 'http:') {
		const destination = new URL(event.url);
		destination.protocol = 'https:';
		destination.port = '';
		return new Response(null, {
			status: 308,
			headers: { Location: destination.href }
		});
	}

	const response = await resolve(event);
	if (event.url.protocol === 'https:') {
		// Scope this to Media Club; do not enroll unrelated subdomains or preload the domain.
		response.headers.set('Strict-Transport-Security', 'max-age=31536000');
	}
	return response;
};
