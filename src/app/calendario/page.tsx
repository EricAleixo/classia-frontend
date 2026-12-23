import { ssr } from '@/lib/server';
import View from './view';

export default ssr(() => ['live', 'activities', 'classrooms'], View);
