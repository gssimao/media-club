import type { RequestEvent } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { transportSecurity } from './transport-security';

function requestEvent(url: string, method = 'GET') {
	return { url: new URL(url), request: new Request(url, { method }) } as RequestEvent;
}

describe('public site HTTPS enforcement', () => {
	it.each(['GET', 'HEAD', 'POST'])(
		'redirects HTTP %s before the app can read sessions or process a form',
		async (method) => {
			const resolve = vi.fn();
			const response = await transportSecurity({
				event: requestEvent('http://mediaclub.gssimao.com/login?next=%2Fadmin', method),
				resolve
			});
			expect(response.status).toBe(308);
			expect(response.headers.get('Location')).toBe(
				'https://mediaclub.gssimao.com/login?next=%2Fadmin'
			);
			expect(response.headers.has('Strict-Transport-Security')).toBe(false);
			expect(resolve).not.toHaveBeenCalled();
		}
	);

	it.each([200, 404])(
		'sets host-only HSTS on an HTTPS %s response without redirecting',
		async (status) => {
			const resolve = vi.fn(async () => new Response('page', { status }));
			const response = await transportSecurity({
				event: requestEvent('https://mediaclub.gssimao.com/shows'),
				resolve
			});
			expect(resolve).toHaveBeenCalledOnce();
			expect(response.status).toBe(status);
			expect(response.headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
			expect(response.headers.has('Location')).toBe(false);
			expect(await response.text()).toBe('page');
		}
	);

	it.each([
		'http://localhost:5173/login',
		'http://127.0.0.1:4173/',
		'https://preview.example.com/'
	])('leaves development and other deployments unchanged: %s', async (url) => {
		const resolve = vi.fn(async () => new Response('page'));
		const response = await transportSecurity({ event: requestEvent(url), resolve });
		expect(resolve).toHaveBeenCalledOnce();
		expect(response.status).toBe(200);
		expect(response.headers.has('Strict-Transport-Security')).toBe(false);
		expect(response.headers.has('Location')).toBe(false);
	});
});
