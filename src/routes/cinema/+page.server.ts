import { cinemaHub } from '../../lib/server/cities';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => cinemaHub();
