import { Request, Response, NextFunction } from 'express';
import { sendSuccess } from '../utils/standardResponse.js';
import { serializeEvent } from '../utils/event.util.js';
import * as eventService from '../services/events/event.service.js';
import { TemporalMode } from '../types/temporal.js';

export const getEvents = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const events = await eventService.getEvents();
        return sendSuccess(res, { data: events.map(serializeEvent), message: 'Events retrieved' });
    } catch (err) {
        next(err);
    }
};

export const getEventById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { eventId } = req.params;
        const event = await eventService.getEventById(eventId);
        return sendSuccess(res, { data: serializeEvent(event), message: 'Event retrieved' });
    } catch (err) {
        next(err);
    }
};

export const processEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { eventId } = req.params;
        const { temporalContext, window, fetcherConfigs, processConfig } = req.body;

        const result = await eventService.processEvent(
            eventId,
            {
                effectiveAt: new Date(temporalContext.effectiveAt),
                mode: temporalContext.mode as TemporalMode,
            },
            window,
            fetcherConfigs,
            processConfig,
        );

        const expand = req.query.expand === 'true';
        if (expand) {
            return sendSuccess(res, { data: result, message: 'Event processed' });
        } else {
            const fetchs = result.fetchs.map((fetch) =>
                Object.fromEntries(Object.entries(fetch).filter(([key]) => key !== 'data')),
            );
            return sendSuccess(res, {
                data: {
                    ...result,
                    fetchs,
                },
                message: 'Event processed',
            });
        }
    } catch (err) {
        next(err);
    }
};

export const validateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { eventId } = req.params;
        const { fetcherConfigs, processConfig } = req.body;
        const isPartial = req.query.partial === 'true';

        const result = await eventService.validateEvent(
            eventId,
            fetcherConfigs,
            processConfig,
            isPartial,
        );
        if (!result.valid) {
            return sendSuccess(res, {
                data: result,
                message: 'Event validation failed',
            });
        }
        return sendSuccess(res, { data: result, message: 'Event validation passed' });
    } catch (err) {
        next(err);
    }
};
