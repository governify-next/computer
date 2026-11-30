import { z } from 'zod';
import { IEvent } from '../../../types/event.js';
import { IFetch } from '../../../types/fetch.js';
import { getFetchByFetcherId } from '../utils/fetcher.util.js';
import { getPeriodStartDateFromAnchorDateAndPeriod } from '../utils/window.util.js';
import {
    AssigneeEvent,
    IHistoricalProjectIssueGithub,
    IProjectIssueGithub,
    IPullRequestGithub,
    IssueEvent,
    PullRequestConnectionEvent,
    TimelineEvent,
    TypeEvent,
} from '../../../types/github.event.js';
import {
    columnsSchema,
    pullRequestStatusSchema,
    PullRequestType,
    typeSchema,
    usernameSchema,
    usernamesSchema,
} from '../../../types/schema.js';

const getProjectIssues = (fetchs: IFetch[]): IProjectIssueGithub[] => {
    const items = getFetchByFetcherId('FT_SNAP_GQL_GITHUB_PROJECTV2_ITEMS', fetchs)
        .data as IProjectIssueGithub[];
    return items.filter((item) => item.content?.__typename === 'Issue');
};

const getHistoricalProjectIssues = (fetchs: IFetch[]): IHistoricalProjectIssueGithub[] => {
    const items = getFetchByFetcherId('FT_HIST_GQL_GITHUB_PROJECTV2_ITEMS', fetchs)
        .data as IHistoricalProjectIssueGithub[];
    return items.filter((item) => item.content?.__typename === 'Issue');
};

const getPullRequests = (fetchs: IFetch[]): IPullRequestGithub[] => {
    return getFetchByFetcherId('FT_HIST_GQL_GITHUB_PULL_REQUESTS', fetchs)
        .data as IPullRequestGithub[];
};

const getLastEventByDate = (events: TimelineEvent[], date: Date, from?: Date) => {
    return events
        .filter(
            (event) =>
                new Date(event.createdAt) <= date && (!from || new Date(event.createdAt) >= from),
        )
        .at(-1);
};

const isIssueAtAnyStatus = (issue: IProjectIssueGithub, statuses: string[]): boolean => {
    const status = issue.fieldValueByName?.status;
    return status != null && statuses.includes(status);
};

const isIssueAtAnyStatusTimeline = (
    issue: IHistoricalProjectIssueGithub,
    statuses: string[],
    date: Date,
    from?: Date,
): boolean => {
    const timelineItems = issue.content.timelineItems.nodes.filter(
        (item): item is IssueEvent => item.__typename === 'ProjectV2ItemStatusChangedEvent',
    );
    const statusInThatMoment = getLastEventByDate(timelineItems, date, from) as
        | IssueEvent
        | undefined;
    return statusInThatMoment != null && statuses.includes(statusInThatMoment.status);
};

const isIssueAtType = (issue: IProjectIssueGithub, type: string) => {
    return issue.content.issueType?.name === type;
};

const isIssueAtTypeTimeline = (issue: IHistoricalProjectIssueGithub, type: string, date: Date) => {
    const typeEvents = issue.content.timelineItems.nodes.filter(
        (item): item is TypeEvent =>
            item.__typename === 'IssueTypeAddedEvent' ||
            item.__typename === 'IssueTypeRemovedEvent' ||
            item.__typename === 'IssueTypeChangedEvent',
    );

    const typeInThatMoment = getLastEventByDate(typeEvents, date) as TypeEvent | undefined;
    return (
        typeInThatMoment != null &&
        typeInThatMoment.__typename !== 'IssueTypeRemovedEvent' &&
        type === typeInThatMoment.issueType.name
    );
};

const isIssueAssignedToUsernames = (issue: IProjectIssueGithub, usernames: string[]) => {
    const assignees = issue.content.assignees.nodes.map((user) => user.login);
    return usernames.every((username) => assignees.includes(username));
};

const isIssueAssignedToUsernamesTimeline = (
    issue: IHistoricalProjectIssueGithub,
    usernames: string[],
    date: Date,
) => {
    const assignees = new Set<string>();
    const assigneeEvents = issue.content.timelineItems.nodes.filter(
        (item): item is AssigneeEvent =>
            new Date(item.createdAt) <= date &&
            (item.__typename === 'AssignedEvent' || item.__typename === 'UnassignedEvent') &&
            item.assignee.__typename === 'User',
    );
    for (const event of assigneeEvents) {
        if (event.__typename === 'AssignedEvent') {
            assignees.add(event.assignee.login);
        } else {
            assignees.delete(event.assignee.login);
        }
    }

    return usernames.every((username) => assignees.has(username));
};

const isPrInStatusTimeline = (
    closedAt: string | null,
    mergedAt: string | null,
    status: PullRequestType,
    date: Date,
) => {
    const closed = closedAt != null && new Date(closedAt) <= date;
    const merged = mergedAt != null && new Date(mergedAt) <= date;
    if (status === 'OPEN') return !closed && !merged;
    if (status === 'MERGED') return merged;
    return closed && !merged; // CLOSED status
};

const isIssueAssociatedToPullRequestByStatus = (
    issue: IProjectIssueGithub,
    status: PullRequestType,
) => {
    return issue.content.closedByPullRequestsReferences.nodes.some((pr) => pr.state === status);
};

const isIssueAssociatedToPullRequestByStatusTimeline = (
    issue: IHistoricalProjectIssueGithub,
    status: PullRequestType,
    date: Date,
) => {
    // 1. Get associated pull requests in that moment
    const lastEventByPr = new Map<number, PullRequestConnectionEvent>();
    // Add PRs to map by number
    for (const item of issue.content.timelineItems.nodes) {
        if (
            (item.__typename !== 'ConnectedEvent' && item.__typename !== 'DisconnectedEvent') ||
            item.subject.__typename !== 'PullRequest' ||
            new Date(item.createdAt) > date
        ) {
            continue;
        } else {
            lastEventByPr.set(item.subject.number, item);
        }
    }
    for (const lastEvent of lastEventByPr.values()) {
        if (lastEvent.__typename !== 'ConnectedEvent') continue;
        // 2. Check if any of the associated Prs is in the specified status
        const { closedAt, mergedAt } = lastEvent.subject;
        if (isPrInStatusTimeline(closedAt, mergedAt, status, date)) {
            return true;
        }
    }
    return false;
};

export const EV_SNAP_GQL_GITHUB_ISSUES_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE: IEvent = {
    id: 'EV_SNAP_GQL_GITHUB_ISSUES_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE',
    info: {
        title: 'Issues by Status',
        description:
            'Issues in the specified status columns of the GitHub ProjectV2. Optionally filtered by assignees and issue type.',
        example:
            'If columns is ["In Progress"], type is "Task" and usernames is ["alice"], from #1 (In Progress, Task, alice), #2 (In Progress, Bug, alice), #3 (Done, Task, alice) and #4 (In Progress, Task, bob) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_GQL_GITHUB_PROJECTV2_ITEMS'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        usernames: usernamesSchema.optional(),
        type: typeSchema,
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, usernames, type } = processConfig as {
            columns: string[];
            usernames?: string[];
            type?: string;
        };
        const issues = getProjectIssues(fetchs);

        return issues.filter(
            (issue) =>
                isIssueAtAnyStatus(issue, columns) &&
                (!usernames || isIssueAssignedToUsernames(issue, usernames)) &&
                (!type || isIssueAtType(issue, type)),
        );
    },
};

export const EV_SNAP_GQL_GITHUB_ISSUES_WITH_BRANCHES_BY_COLUMN_BY_TYPE: IEvent = {
    id: 'EV_SNAP_GQL_GITHUB_ISSUES_WITH_BRANCHES_BY_COLUMN_BY_TYPE',
    info: {
        title: 'Issues by Status with Associated Branches',
        description:
            'Issues in the specified status columns of the GitHub ProjectV2 with at least one linked branch. Optionally filtered by issue type.',
        example:
            'If columns is ["In Progress"], from #1 (In Progress, with branch), #2 (In Progress, no branch) and #3 (Done, with branch) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_GQL_GITHUB_PROJECTV2_ITEMS'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        type: typeSchema,
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, type } = processConfig as { columns: string[]; type?: string };
        const issues = getProjectIssues(fetchs);
        return issues.filter(
            (issue) =>
                isIssueAtAnyStatus(issue, columns) &&
                (!type || isIssueAtType(issue, type)) &&
                issue.content.linkedBranches.nodes.length > 0,
        );
    },
};

export const EV_SNAP_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_BY_TYPE: IEvent = {
    id: 'EV_SNAP_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_BY_TYPE',
    info: {
        title: 'Issues by Status with Associated Pull Requests by Pull Request State',
        description:
            'Issues in the specified status columns of the GitHub ProjectV2 with at least one associated pull request in the specified state. Optionally filtered by issue type.',
        example:
            'If columns is ["In Review"] and status is "OPEN", from #1 (In Review, open PR), #2 (In Review, merged PR) and #3 (Done, open PR) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_GQL_GITHUB_PROJECTV2_ITEMS'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        status: pullRequestStatusSchema,
        type: typeSchema,
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, status, type } = processConfig as {
            columns: string[];
            status: PullRequestType;
            type?: string;
        };
        const issues = getProjectIssues(fetchs);
        return issues.filter(
            (issue) =>
                isIssueAtAnyStatus(issue, columns) &&
                (!type || isIssueAtType(issue, type)) &&
                isIssueAssociatedToPullRequestByStatus(issue, status),
        );
    },
};

export const EV_SNAP_GQL_GITHUB_ISSUES_WITH_DIFFERENT_BRANCHES_BY_COLUMN_BY_TYPE: IEvent = {
    id: 'EV_SNAP_GQL_GITHUB_ISSUES_WITH_DIFFERENT_BRANCHES_BY_COLUMN_BY_TYPE',
    info: {
        title: 'Distinct Branches by Status',
        description:
            'Issues in the specified status columns of the GitHub ProjectV2 that link at least one branch not already linked by a previous issue. Optionally filtered by issue type.',
        example:
            'If columns is ["In Progress"], from #1 (feat/a), #2 (feat/a) and #3 (feat/b), all In Progress, the event returns #1 and #3.',
    },
    fetcherIds: ['FT_SNAP_GQL_GITHUB_PROJECTV2_ITEMS'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        type: typeSchema,
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, type } = processConfig as { columns: string[]; type?: string };
        const issues = getProjectIssues(fetchs);
        const knownBranches = new Set<string>();
        const issuesWithDifferentBranches: IProjectIssueGithub[] = [];
        // TODO: se puede integrar con el evento de zenhub que comparte lógica interna
        for (const issue of issues.filter(
            (issue) => isIssueAtAnyStatus(issue, columns) && (!type || isIssueAtType(issue, type)),
        )) {
            let issueAdded = false;

            for (const branch of issue.content.linkedBranches.nodes) {
                const branchName = branch.ref?.name;
                if (!branchName || knownBranches.has(branchName)) continue;

                knownBranches.add(branchName);
                if (!issueAdded) {
                    issuesWithDifferentBranches.push(issue);
                    issueAdded = true;
                }
            }
        }

        return issuesWithDifferentBranches;
    },
};

export const EV_SNAP_GQL_GITHUB_ISSUES_UPDATED_IN_PERIOD_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE: IEvent =
    {
        id: 'EV_SNAP_GQL_GITHUB_ISSUES_UPDATED_IN_PERIOD_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE',
        info: {
            title: 'Issues by Status Assigned to Member Filtered by Period',
            description:
                'Issues in the specified status columns of the GitHub ProjectV2, assigned to the given usernames and updated within the current period window. Optionally filtered by issue type.',
            example:
                'With a weekly window, if columns is ["Done"] and usernames is ["alice"], from #1 (Done, alice, updated this week), #2 (Done, alice, updated last week) and #3 (Done, bob, updated this week) the event returns #1.',
        },
        fetcherIds: ['FT_SNAP_GQL_GITHUB_PROJECTV2_ITEMS'],
        processConfigSchema: z.object({
            columns: columnsSchema,
            usernames: usernamesSchema,
            type: typeSchema,
        }),
        process(date, window, fetchs, processConfig): Record<string, unknown>[] {
            const { columns, usernames, type } = processConfig as {
                columns: string[];
                usernames: string[];
                type?: string;
            };
            const issues = getProjectIssues(fetchs);
            const from = getPeriodStartDateFromAnchorDateAndPeriod(
                date,
                window.anchorDate,
                window.period,
            );
            const to = new Date(date);
            return issues.filter((issue) => {
                const updatedAt = new Date(issue.content.updatedAt);
                return (
                    isIssueAtAnyStatus(issue, columns) &&
                    (!type || isIssueAtType(issue, type)) &&
                    isIssueAssignedToUsernames(issue, usernames) &&
                    updatedAt >= from &&
                    updatedAt <= to
                );
            });
        },
    };

export const EV_HIST_GQL_GITHUB_ISSUES_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE: IEvent = {
    id: 'EV_HIST_GQL_GITHUB_ISSUES_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE',
    info: {
        title: 'Issues by Status',
        description:
            'Issues in the specified status columns of the GitHub ProjectV2 at the evaluation date. Optionally filtered by assignees and issue type.',
        example:
            'If columns is ["In Progress"] and usernames is ["alice"], from #1 (In Progress, alice), #2 (moved to Done before the date, alice) and #3 (In Progress, unassigned from alice before the date) the event returns #1.',
    },
    fetcherIds: ['FT_HIST_GQL_GITHUB_PROJECTV2_ITEMS'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        usernames: usernamesSchema.optional(),
        type: typeSchema,
    }),
    process(date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, usernames, type } = processConfig as {
            columns: string[];
            usernames?: string[];
            type?: string;
        };
        const issues = getHistoricalProjectIssues(fetchs);

        return issues.filter(
            (issue) =>
                isIssueAtAnyStatusTimeline(issue, columns, date) &&
                (!usernames || isIssueAssignedToUsernamesTimeline(issue, usernames, date)) &&
                (!type || isIssueAtTypeTimeline(issue, type, date)),
        );
    },
};

export const EV_HIST_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_BY_TYPE: IEvent = {
    id: 'EV_HIST_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_BY_TYPE',
    info: {
        title: 'Issues by Status with Associated Pull Requests by Pull Request State',
        description:
            'Issues in the specified status columns of the GitHub ProjectV2 at the evaluation date with at least one associated pull request in the specified state. Optionally filtered by issue type.',
        example:
            'If columns is ["In Review"] and status is "OPEN", from #1 (In Review, open PR), #2 (In Review, PR merged before the date) and #3 (In Review, PR disconnected) the event returns #1.',
    },
    fetcherIds: ['FT_HIST_GQL_GITHUB_PROJECTV2_ITEMS'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        status: pullRequestStatusSchema,
        type: typeSchema,
    }),
    process(date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, status, type } = processConfig as {
            columns: string[];
            status: PullRequestType;
            type?: string;
        };
        const issues = getHistoricalProjectIssues(fetchs);
        return issues.filter(
            (issue) =>
                isIssueAtAnyStatusTimeline(issue, columns, date) &&
                (!type || isIssueAtTypeTimeline(issue, type, date)) &&
                isIssueAssociatedToPullRequestByStatusTimeline(issue, status, date),
        );
    },
};

export const EV_HIST_GQL_GITHUB_ISSUES_MOVED_IN_PERIOD_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE: IEvent =
    {
        id: 'EV_HIST_GQL_GITHUB_ISSUES_MOVED_IN_PERIOD_BY_COLUMN_ASSIGNED_TO_MEMBERS_BY_TYPE',
        info: {
            title: 'Issues by Status Assigned to Member Filtered by Period',
            description:
                'Issues of the GitHub ProjectV2 assigned to the given usernames whose last move within the current period window was to one of the specified columns. Optionally filtered by issue type.',
            example:
                'With a weekly window, if columns is ["Done"] and usernames is ["alice"], from #1 (moved to Done this week, alice), #2 (moved to Done last week, alice) and #3 (moved to Done this week, bob) the event returns #1.',
        },
        fetcherIds: ['FT_HIST_GQL_GITHUB_PROJECTV2_ITEMS'],
        processConfigSchema: z.object({
            columns: columnsSchema,
            usernames: usernamesSchema,
            type: typeSchema,
        }),
        process(date, window, fetchs, processConfig): Record<string, unknown>[] {
            const { columns, usernames, type } = processConfig as {
                columns: string[];
                usernames: string[];
                type?: string;
            };
            const issues = getHistoricalProjectIssues(fetchs);
            const from = getPeriodStartDateFromAnchorDateAndPeriod(
                date,
                window.anchorDate,
                window.period,
            );
            return issues.filter(
                (issue) =>
                    isIssueAtAnyStatusTimeline(issue, columns, date, from) &&
                    (!type || isIssueAtTypeTimeline(issue, type, date)) &&
                    isIssueAssignedToUsernamesTimeline(issue, usernames, date),
            );
        },
    };

export const EV_HIST_GQL_GITHUB_MERGED_PULL_REQUESTS_MERGED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITHUB_MERGED_PULL_REQUESTS_MERGED_BY_MEMBER',
    info: {
        title: 'Merged Pull Requests',
        description:
            'Pull requests merged within the current period window. Optionally filtered by the user who performed the merge.',
        example:
            'With a weekly window, if username is "alice", from #1 (merged by alice this week), #2 (merged by bob this week) and #3 (merged by alice last week) the event returns #1.',
    },
    fetcherIds: ['FT_HIST_GQL_GITHUB_PULL_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema.optional(),
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const pullRequests = getPullRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return pullRequests.filter((pr) => {
            if (!pr.mergedAt) return false;
            const mergedAt = new Date(pr.mergedAt);
            return (
                mergedAt >= from &&
                mergedAt <= to &&
                (!processConfig.username || pr.mergedBy?.login === processConfig.username)
            );
        });
    },
};

export const EV_HIST_GQL_GITHUB_MERGED_PULL_REQUESTS_WITH_REVIEWS_BY_STATE_MERGED_BY_MEMBER: IEvent =
    {
        id: 'EV_HIST_GQL_GITHUB_MERGED_PULL_REQUESTS_WITH_REVIEWS_BY_STATE_MERGED_BY_MEMBER',
        info: {
            title: 'Merged Pull Requests by Review State',
            description:
                'Pull requests merged within the current period window with at least one review in the specified state. Optionally filtered by the user who performed the merge.',
            example:
                'With a weekly window, if reviewState is "APPROVED" and username is "alice", from #1 (merged by alice this week, approved), #2 (merged by alice this week, only commented) and #3 (merged by bob this week, approved) the event returns #1.',
        },
        fetcherIds: ['FT_HIST_GQL_GITHUB_PULL_REQUESTS'],
        processConfigSchema: z.object({
            username: usernameSchema.optional(),
            reviewState: z.enum([
                'APPROVED',
                'CHANGES_REQUESTED',
                'COMMENTED',
                'DISMISSED',
                'PENDING',
            ]),
        }),
        process(date, window, fetchs, processConfig): Record<string, unknown>[] {
            const pullRequests = getPullRequests(fetchs);
            const from = getPeriodStartDateFromAnchorDateAndPeriod(
                date,
                window.anchorDate,
                window.period,
            );
            const to = new Date(date);
            return pullRequests.filter((pr) => {
                if (!pr.mergedAt) return false;
                const mergedAt = new Date(pr.mergedAt);
                return (
                    mergedAt >= from &&
                    mergedAt <= to &&
                    (!processConfig.username || pr.mergedBy?.login === processConfig.username) &&
                    pr.reviews.nodes.some(
                        (review) =>
                            review.state === processConfig.reviewState &&
                            new Date(review.createdAt) <= to,
                    )
                );
            });
        },
    };

export const EV_HIST_GQL_GITHUB_REVIEWABLE_PULL_REQUESTS_NOT_AUTHORED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITHUB_REVIEWABLE_PULL_REQUESTS_NOT_AUTHORED_BY_MEMBER',
    info: {
        title: 'Reviewable Pull Requests from Others',
        description:
            'Pull requests not authored by the specified member that were open at some point during the current period window.',
        example:
            'With a weekly window, if username is "alice", from #1 (by bob, open), #2 (by bob, merged this week), #3 (by bob, merged last week) and #4 (by alice, open) the event returns #1 and #2.',
    },
    fetcherIds: ['FT_HIST_GQL_GITHUB_PULL_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema,
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const pullRequests = getPullRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return pullRequests.filter((pr) => {
            if (pr.author.login === processConfig.username) return false;
            if (
                new Date(pr.createdAt) <= to &&
                isPrInStatusTimeline(pr.closedAt, pr.mergedAt, 'OPEN', to)
            )
                return true;
            if (isPrInStatusTimeline(pr.closedAt, pr.mergedAt, 'MERGED', to) && pr.mergedAt) {
                const createdAt = new Date(pr.createdAt);
                const mergedAt = new Date(pr.mergedAt);
                return (
                    Math.max(from.getTime(), createdAt.getTime()) <=
                    Math.min(to.getTime(), mergedAt.getTime())
                );
            }
            if (isPrInStatusTimeline(pr.closedAt, pr.mergedAt, 'CLOSED', to) && pr.closedAt) {
                const createdAt = new Date(pr.createdAt);
                const closedAt = new Date(pr.closedAt);
                return (
                    Math.max(from.getTime(), createdAt.getTime()) <=
                    Math.min(to.getTime(), closedAt.getTime())
                );
            }
            return false;
        });
    },
};

export const EV_HIST_GQL_GITHUB_REVIEWABLE_PULL_REQUESTS_COMMENTED_OR_REVIEWED_BY_MEMBER: IEvent = {
    id: 'EV_HIST_GQL_GITHUB_REVIEWABLE_PULL_REQUESTS_COMMENTED_OR_REVIEWED_BY_MEMBER',
    info: {
        title: 'Pull Requests from Others with Participation by Member',
        description:
            'Pull requests not authored by the specified member, open at some point during the current period window, where the member left a comment or a review with text within the window.',
        example:
            'With a weekly window, if username is "alice", from #1 (by bob, commented by alice this week), #2 (by bob, approved by alice without text) and #3 (by alice, commented by alice) the event returns #1.',
    },
    fetcherIds: ['FT_HIST_GQL_GITHUB_PULL_REQUESTS'],
    processConfigSchema: z.object({
        username: usernameSchema,
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const pullRequests = getPullRequests(fetchs);
        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);
        return pullRequests.filter((pr) => {
            if (pr.author.login === processConfig.username) return false;

            const isReviewable =
                // PR currently OPEN in the period
                (new Date(pr.createdAt) <= to &&
                    isPrInStatusTimeline(pr.closedAt, pr.mergedAt, 'OPEN', to)) ||
                // PR finalized MERGED in the period but had OPEN interval on it
                (isPrInStatusTimeline(pr.closedAt, pr.mergedAt, 'MERGED', to) &&
                    pr.mergedAt &&
                    Math.max(from.getTime(), new Date(pr.createdAt).getTime()) <=
                        Math.min(to.getTime(), new Date(pr.mergedAt).getTime())) ||
                // PR finalized CLOSED in the period but had OPEN interval on it
                (isPrInStatusTimeline(pr.closedAt, pr.mergedAt, 'CLOSED', to) &&
                    pr.closedAt &&
                    Math.max(from.getTime(), new Date(pr.createdAt).getTime()) <=
                        Math.min(to.getTime(), new Date(pr.closedAt).getTime()));
            if (!isReviewable) return false;

            const hasComment = pr.comments.nodes.some((c) => {
                const commentDate = new Date(c.createdAt);
                return (
                    c.author.login === processConfig.username &&
                    commentDate >= from &&
                    commentDate <= to
                );
            });
            if (hasComment) return true;

            return pr.reviews.nodes.some((r) => {
                const reviewDate = new Date(r.createdAt);
                return (
                    r.bodyText.length > 0 &&
                    r.author.login === processConfig.username &&
                    reviewDate >= from &&
                    reviewDate <= to
                );
            });
        });
    },
};
