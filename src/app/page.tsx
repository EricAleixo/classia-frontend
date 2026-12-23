import { ssr } from '@/lib/server';
import View from './view';

export default ssr(() => ['classrooms', 'courses', 'live', 'materials', 'activities'], View);
