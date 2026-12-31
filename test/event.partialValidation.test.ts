import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateEvent } from '../src/controllers/event.controller.js';
import * as eventService from '../src/services/events/event.service.js';
import * as fetcherIntegration from '../src/integrations/fetcher.integration.js';

const eventId = 'EV_SNAP_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_BY_TYPE';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('partial event config validation', () => {
    it.each(eventService.getEvents().map(({ id }) => id))(
        'accepts an empty partial processConfig in %s',
        async (id) => {
            expect(await eventService.validateEvent(id, undefined, {}, true)).toEqual({
                valid: true,
            });
        },
    );

    it('accepts a subset of the fields that is rejected as a complete config', async () => {
        const config = { columns: ['In Progress'] };

        expect(await eventService.validateEvent(eventId, undefined, config, true)).toEqual({
            valid: true,
        });
        expect(await eventService.validateEvent(eventId, undefined, config)).toMatchObject({
            valid: false,
        });
    });

    it.each([
        ['a field with the wrong type', { columns: 'In Progress' }, { path: ['columns'] }],
        ['an unknown field', { column: ['In Progress'] }, { keys: ['column'] }],
    ])('rejects %s', async (_case, config, issue) => {
        expect(await eventService.validateEvent(eventId, undefined, config, true)).toMatchObject({
            valid: false,
            error: 'Invalid processConfig',
            issues: [{ source: 'processConfig', ...issue }],
        });
    });

    it('rejects an unknown field in a complete config', async () => {
        const config = { columns: ['In Progress'], status: 'OPEN', type: 'Task' };

        expect(await eventService.validateEvent(eventId, undefined, config)).toEqual({
            valid: true,
        });
        expect(
            await eventService.validateEvent(eventId, undefined, { ...config, usernme: 'alice' }),
        ).toMatchObject({
            valid: false,
            error: 'Invalid processConfig',
            issues: [{ source: 'processConfig', keys: ['usernme'] }],
        });
    });

    it.each([
        ['missing', () => [], 'Missing fetcherConfig for fetcherIds: '],
        [
            'unexpected',
            (fetcherIds: string[]) => [...fetcherIds, 'FT_UNEXPECTED'],
            `Event ${eventId} does not use fetcherIds: FT_UNEXPECTED`,
        ],
    ])('rejects %s fetchers', async (_case, getFetcherIds, error) => {
        const validateFetcherSpy = vi.spyOn(fetcherIntegration, 'validateFetcher');
        const { fetcherIds } = eventService.getEventById(eventId);

        const result = await eventService.validateEvent(
            eventId,
            getFetcherIds(fetcherIds).map((fetcherId) => ({ fetcherId, fetcherConfig: {} })),
            {},
            true,
        );

        expect(result).toEqual({ valid: false, error: expect.stringContaining(error) });
        expect(validateFetcherSpy).not.toHaveBeenCalled();
    });

    it('rejects an event whose fetcher does not exist in the collector', async () => {
        const error = 'Fetcher not found';
        vi.spyOn(fetcherIntegration, 'validateFetcher').mockResolvedValue({
            data: { valid: false, error },
        });
        const { fetcherIds } = eventService.getEventById(eventId);

        const result = await eventService.validateEvent(
            eventId,
            fetcherIds.map((fetcherId) => ({ fetcherId, fetcherConfig: {} })),
            {},
            true,
        );

        expect(result).toEqual({ valid: false, error });
    });

    it.each([
        ['?partial=true', true],
        ['', false],
    ])('forwards the partial mode to the collector with query "%s"', async (query, isPartial) => {
        const validateFetcherSpy = vi
            .spyOn(fetcherIntegration, 'validateFetcher')
            .mockResolvedValue({ data: { valid: true } });
        const { fetcherIds } = eventService.getEventById(eventId);
        const app = express();
        app.use(express.json());
        app.post('/events/:eventId/validate', validateEvent);

        const response = await request(app)
            .post(`/events/${eventId}/validate${query}`)
            .send({
                fetcherConfigs: fetcherIds.map((fetcherId) => ({ fetcherId, fetcherConfig: {} })),
                processConfig: {},
            });

        expect(response.body.data.valid).toBe(isPartial);
        expect(validateFetcherSpy).toHaveBeenCalledWith(fetcherIds[0], {}, isPartial);
    });
});
