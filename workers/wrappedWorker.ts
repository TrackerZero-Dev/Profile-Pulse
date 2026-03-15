import { processStats } from '../services/wrappedStats';

self.onmessage = (e: MessageEvent) => {
    const { list, year, scoreFormat, activities } = e.data;
    try {
        const stats = processStats(list, year, scoreFormat, activities);
        self.postMessage({ type: 'SUCCESS', stats });
    } catch (error: any) {
        self.postMessage({ type: 'ERROR', error: error.message });
    }
};
