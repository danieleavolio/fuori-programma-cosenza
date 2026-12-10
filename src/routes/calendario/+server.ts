import { redirect } from '@sveltejs/kit';

// La vecchia pagina del calendario: i link in giro portano alla newsletter.
export const GET = () => redirect(301, '/newsletter');
