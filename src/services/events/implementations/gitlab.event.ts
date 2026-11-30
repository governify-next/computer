import { z } from 'zod';
import { IEvent } from '../../../types/event.js';
import { IFetch } from '../../../types/fetch.js';
import { getFetchByFetcherId } from '../utils/fetcher.util.js';
import { getPeriodStartDateFromAnchorDateAndPeriod } from '../utils/window.util.js';
import { ICommitGitlab, IItemGitlab, IMergeRequestGitlab } from '../../../types/gitlab.event.js';
import { usernameSchema } from '../../../types/schema.js';

const getCommits = (fetchs: IFetch[]): ICommitGitlab[] => {
    return getFetchByFetcherId('FT_HIST_REST_GITLAB_COMMITS', fetchs).data as ICommitGitlab[];
};

const getMergeRequests = (fetchs: IFetch[]): IMergeRequestGitlab[] => {
    return getFetchByFetcherId('FT_HIST_GQL_GITLAB_MERGE_REQUESTS', fetchs)
        .data as IMergeRequestGitlab[];
};

const getItems = (fetchs: IFetch[]): IItemGitlab[] => {
    return getFetchByFetcherId('FT_SNAP_REST_GITLAB_ISSUES', fetchs).data as IItemGitlab[];
};

export const EV_HIST_REST_GITLAB_NON_MERGE_COMMITS_AUTHORED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_REST_GITLAB_NON_MERGE_COMMITS_AUTHORED_BY_MEMBER',
    info: {
        title: 'GitLab Commits',
        description:
            'Non-merge commits authored within the current period window, on any branch. Optionally filtered by author.',
        example:
            'With a weekly window, if username is "alice", from A (by alice this week), B (merge commit by alice this week) and C (by bob this week) the event returns A.',
    },
    fetcherIds: ['FT_HIST_REST_GITLAB_COMMITS'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const commits = getCommits(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return commits.filter((commit) => {
            const authoredDate = new Date(commit.authored_date);
            return (
                commit.parent_ids.length <= 1 && // 0: initial commit; 1: normal commit; 2: merge commit
                authoredDate >= from &&
                authoredDate <= to &&
                (!processConfig.username || commit.username === processConfig.username)
            );
        });
    },
};

export const EV_HIST_GQL_GITLAB_OPENED_MERGE_REQUESTS_AUTHORED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITLAB_OPENED_MERGE_REQUESTS_AUTHORED_BY_MEMBER',
    info: {
        title: 'GitLab Opened Merge Requests',
        description:
            'Merge requests created within the current period window. Optionally filtered by author.',
        example:
            'With a weekly window, if username is "alice", from !1 (opened by alice this week, already merged), !2 (opened by alice last week) and !3 (opened by bob this week) the event returns !1.',
    },
    fetcherIds: ['FT_HIST_GQL_GITLAB_MERGE_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const mergeRequests = getMergeRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return mergeRequests.filter((mr) => {
            const createdAt = new Date(mr.createdAt);
            return (
                createdAt >= from &&
                createdAt <= to &&
                (!processConfig.username || mr.author?.username === processConfig.username)
            );
        });
    },
};

export const EV_HIST_GQL_GITLAB_MERGED_MERGE_REQUESTS_AUTHORED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITLAB_MERGED_MERGE_REQUESTS_AUTHORED_BY_MEMBER',
    info: {
        title: 'GitLab Merged Merge Requests',
        description:
            'Merge requests merged within the current period window. Optionally filtered by author.',
        example:
            'With a weekly window, if username is "alice", from !1 (by alice, merged by bob this week), !2 (by alice, still open) and !3 (by bob, merged this week) the event returns !1.',
    },
    fetcherIds: ['FT_HIST_GQL_GITLAB_MERGE_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const mergeRequests = getMergeRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return mergeRequests.filter((mr) => {
            if (!mr.mergedAt) return false;
            const mergedAt = new Date(mr.mergedAt);
            return (
                mergedAt >= from &&
                mergedAt <= to &&
                (!processConfig.username || mr.author?.username === processConfig.username)
            );
        });
    },
};

export const EV_HIST_GQL_GITLAB_MERGE_REQUEST_COMMENTS_AUTHORED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITLAB_MERGE_REQUEST_COMMENTS_AUTHORED_BY_MEMBER',
    info: {
        title: 'GitLab Merge Request Comments',
        description:
            'Comments posted on merge requests within the current period window. Optionally filtered by author.',
        example:
            'With a weekly window, if username is "alice" and this week she posted 2 comments on !1 and 1 on !2 while bob posted 1 on !1, the event returns her 3 comments.',
    },
    fetcherIds: ['FT_HIST_GQL_GITLAB_MERGE_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const mergeRequests = getMergeRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return mergeRequests.flatMap((mr) =>
            mr.notes.nodes
                .filter((note) => {
                    const createdAt = new Date(note.createdAt);
                    return (
                        !note.system &&
                        createdAt >= from &&
                        createdAt <= to &&
                        (!processConfig.username ||
                            note.author?.username === processConfig.username)
                    );
                })
                .map((note) => ({ ...mr, notes: { nodes: [note] } })),
        );
    },
};

export const EV_HIST_GQL_GITLAB_MERGE_REQUEST_APPROVALS_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITLAB_MERGE_REQUEST_APPROVALS_BY_MEMBER',
    info: {
        title: 'GitLab Merge Request Approvals',
        description:
            'Approvals submitted on merge requests within the current period window. Optionally filtered by approver.',
        example:
            'With a weekly window, if username is "alice" and this week she approved !1 and !2, later revoking !2, while bob approved !3, the event returns her 2 approvals.',
    },
    fetcherIds: ['FT_HIST_GQL_GITLAB_MERGE_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const mergeRequests = getMergeRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return mergeRequests.flatMap((mr) =>
            mr.notes.nodes
                .filter((note) => {
                    const createdAt = new Date(note.createdAt);
                    return (
                        note.system &&
                        note.systemNoteMetadata?.action === 'approved' &&
                        createdAt >= from &&
                        createdAt <= to &&
                        (!processConfig.username ||
                            note.author?.username === processConfig.username)
                    );
                })
                .map((note) => ({ ...mr, notes: { nodes: [note] } })),
        );
    },
};

export const EV_SNAP_REST_GITLAB_CLOSED_ISSUES_ASSIGNED_TO_MEMBER: IEvent = {
    id: 'EV_SNAP_REST_GITLAB_CLOSED_ISSUES_ASSIGNED_TO_MEMBER',
    info: {
        title: 'GitLab Closed Work Items',
        description:
            'Work items of any type closed within the current period window. Optionally filtered by assignee.',
        example:
            'With a weekly window, if username is "alice", from #1 (assigned to alice, closed by bob this week), #2 (assigned to alice, open) and #3 (assigned to bob, closed this week) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_REST_GITLAB_ISSUES'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const items = getItems(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return items.filter((item) => {
            if (!item.closed_at) return false;
            const closedAt = new Date(item.closed_at);
            return (
                closedAt >= from &&
                closedAt <= to &&
                (!processConfig.username ||
                    item.assignees.some((assignee) => assignee.username === processConfig.username))
            );
        });
    },
};
