import { z } from 'zod';
import { IEvent } from '../types/event.js';

export const serializeEvent = (event: IEvent) => ({
    ...event,
    processConfigSchema: z.toJSONSchema(event.processConfigSchema, { io: 'input' }),
});
