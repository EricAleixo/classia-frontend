import { ssr } from '@/lib/server';
import View from './view';

export default ssr(({ id }) => [`classrooms/${id}`, 'courses', 'activities'], View);
