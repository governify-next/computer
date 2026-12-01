import { z } from 'zod';
import { IEvent } from '../../../types/event.js';
import { IFetch } from '../../../types/fetch.js';
import { getFetchByFetcherId } from '../utils/fetcher.util.js';
import { getPeriodStartDateFromAnchorDateAndPeriod } from '../utils/window.util.js';
import { GithubIssue, ZenhubData, ZenhubIssue } from '../../../types/zenhub.event.js';
import { columnsSchema, pullRequestStatusSchema, usernameSchema } from '../../../types/schema.js';

const getZenhubData = (fetchs: IFetch[]): ZenhubData => {
    return getFetchByFetcherId('FT_SNAP_GQL_ZENHUB_ISSUES', fetchs).data as ZenhubData;
};

const getGithubIssues = (fetchs: IFetch[]): GithubIssue[] => {
    return getFetchByFetcherId('FT_SNAP_GQL_GITHUB_ISSUES', fetchs).data as GithubIssue[];
};

const getZenhubIssuesByColumns = (zenhubData: ZenhubData, columns: string[]): ZenhubIssue[] => {
    return columns.flatMap((column) => {
        if (column === 'Closed') return zenhubData.closedIssues;

        const pipeline = zenhubData.pipelines.find((p) => p.name === column);
        return pipeline?.issues ?? [];
    });
};

const getGithubIssuesMatchingZenhubIssues = (
    githubIssues: GithubIssue[],
    zenhubIssues: ZenhubIssue[],
    extraFilter?: (issue: GithubIssue) => boolean,
): GithubIssue[] => {
    const zenhubIssueNumbers = new Set(zenhubIssues.map((issue) => issue.number));
    return githubIssues.filter(
        (issue) => zenhubIssueNumbers.has(issue.number) && (!extraFilter || extraFilter(issue)),
    );
};

export const EV_SNAP_GQL_ZENHUB_ISSUES_BY_COLUMN_CREATED_AFTER_DATE_ASSIGNED_TO_MEMBER: IEvent = {
    id: 'EV_SNAP_GQL_ZENHUB_ISSUES_BY_COLUMN_CREATED_AFTER_DATE_ASSIGNED_TO_MEMBER',
    info: {
        title: 'ZenHub Issues by Column',
        description:
            'Issues in the specified ZenHub columns. Optionally filtered by creation date and assignee.',
        example:
            'If columns is ["In Progress"] and username is "alice", from #1 (In Progress, alice), #2 (In Progress, bob) and #3 (Done, alice) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_GQL_ZENHUB_ISSUES'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        afterCreatedAt: z.iso.datetime().optional(),
        username: usernameSchema.optional(),
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, afterCreatedAt, username } = processConfig as {
            columns: string[];
            afterCreatedAt?: string;
            username?: string;
        };
        const zenhubData = getZenhubData(fetchs);
        const issues = getZenhubIssuesByColumns(zenhubData, columns);
        const afterDate = afterCreatedAt ? new Date(afterCreatedAt) : null;
        return issues.filter(
            (issue) =>
                (!afterDate || new Date(issue.createdAt) >= afterDate) &&
                (!username || issue.assignees.nodes.some((user) => user.login === username)),
        );
    },
};

export const EV_SNAP_GQL_ZENHUB_SNAP_GQL_GITHUB_ISSUES_WITH_BRANCHES_BY_COLUMN: IEvent = {
    id: 'EV_SNAP_GQL_ZENHUB_SNAP_GQL_GITHUB_ISSUES_WITH_BRANCHES_BY_COLUMN',
    info: {
        title: 'ZenHub Issues by Column with Associated Branches',
        description:
            'GitHub issues in the specified ZenHub columns with at least one linked branch.',
        example:
            'If columns is ["In Progress"], from #1 (In Progress, with branch), #2 (In Progress, no branch) and #3 (Done, with branch) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_GQL_ZENHUB_ISSUES', 'FT_SNAP_GQL_GITHUB_ISSUES'],
    processConfigSchema: z.object({
        columns: columnsSchema,
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns } = processConfig as { columns: string[] };
        const zenhubData = getZenhubData(fetchs);
        const githubIssues = getGithubIssues(fetchs);
        const zenhubIssues = getZenhubIssuesByColumns(zenhubData, columns);
        return getGithubIssuesMatchingZenhubIssues(
            githubIssues,
            zenhubIssues,
            (issue) => issue.linkedBranches.nodes.length > 0, // TODO: puede traer algunas issues con ramas con ref null
        );
    },
};

export const EV_SNAP_GQL_ZENHUB_SNAP_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_CREATED_AFTER_DATE: IEvent =
    {
        id: 'EV_SNAP_GQL_ZENHUB_SNAP_GQL_GITHUB_ISSUES_WITH_PULL_REQUESTS_BY_STATUS_BY_COLUMN_CREATED_AFTER_DATE',
        info: {
            title: 'ZenHub Issues by Column with Associated Pull Requests by Status',
            description:
                'GitHub issues in the specified ZenHub columns with at least one associated pull request in the specified state. Optionally filtered by creation date.',
            example:
                'If columns is ["In Review"] and status is "OPEN", from #1 (In Review, open PR), #2 (In Review, merged PR) and #3 (Done, open PR) the event returns #1.',
        },
        fetcherIds: ['FT_SNAP_GQL_ZENHUB_ISSUES', 'FT_SNAP_GQL_GITHUB_ISSUES'],
        processConfigSchema: z.object({
            columns: columnsSchema,
            status: pullRequestStatusSchema,
            afterCreatedAt: z.iso.datetime().optional(),
        }),
        process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
            const { columns, afterCreatedAt } = processConfig as {
                columns: string[];
                afterCreatedAt?: string;
            };
            const zenhubData = getZenhubData(fetchs);
            const githubIssues = getGithubIssues(fetchs);
            const zenhubIssues = getZenhubIssuesByColumns(zenhubData, columns);
            const matchedGithubIssues = getGithubIssuesMatchingZenhubIssues(
                githubIssues,
                zenhubIssues,
            );
            let filteredIssues = matchedGithubIssues.filter((issue) =>
                issue.closedByPullRequestsReferences.nodes.some(
                    (pr) => pr.state === processConfig.status,
                ),
            );
            if (afterCreatedAt) {
                const afterDate = new Date(afterCreatedAt);
                filteredIssues = filteredIssues.filter(
                    (issue) => new Date(issue.createdAt) >= afterDate,
                );
            }
            return filteredIssues;
        },
    };

// TODO: el sistema actual (legacy del antiguo) puede no funcionar bien para algún caso límite
// Ej: is1->[a,b], is2->[a], devuelve 1, aunque podrían ser 2 si se coge primero is2
// Esto se puede resolver con algoritmos como maximum matching.
export const EV_SNAP_GQL_ZENHUB_SNAP_GQL_GITHUB_ISSUES_WITH_DIFFERENT_BRANCHES_BY_COLUMN: IEvent = {
    id: 'EV_SNAP_GQL_ZENHUB_SNAP_GQL_GITHUB_ISSUES_WITH_DIFFERENT_BRANCHES_BY_COLUMN',
    info: {
        title: 'ZenHub Issues with Different Branches',
        description:
            'GitHub issues in the specified ZenHub columns that link at least one branch not already linked by a previous issue.',
        example:
            'If columns is ["In Progress"], from #1 (feat/a), #2 (feat/a) and #3 (feat/b), all In Progress, the event returns #1 and #3.',
    },
    fetcherIds: ['FT_SNAP_GQL_ZENHUB_ISSUES', 'FT_SNAP_GQL_GITHUB_ISSUES'],
    processConfigSchema: z.object({
        columns: columnsSchema,
    }),
    process(_date, _window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns } = processConfig as { columns: string[] };
        const zenhubData = getZenhubData(fetchs);
        const githubIssues = getGithubIssues(fetchs);
        const zenhubIssues = getZenhubIssuesByColumns(zenhubData, columns);
        const matchedGithubIssues = getGithubIssuesMatchingZenhubIssues(
            githubIssues,
            zenhubIssues,
            (issue) => issue.linkedBranches.nodes.length > 0,
        );
        const knownBranches = new Set<string>();
        const issuesWithDifferentBranches: GithubIssue[] = [];

        for (const issue of matchedGithubIssues) {
            let issueAdded = false;
            // TODO: se puede integrar con el evento de zenhub que comparte lógica interna
            for (const branch of issue.linkedBranches.nodes) {
                const branchName = branch.ref?.name;
                if (!branchName || knownBranches.has(branchName)) continue; // Algunas issues pueden venir con ref a null que github no puede resolver

                knownBranches.add(branch.ref.name);
                if (!issueAdded) {
                    issuesWithDifferentBranches.push(issue);
                    issueAdded = true;
                }
            }
        }

        return issuesWithDifferentBranches;
    },
};

export const EV_SNAP_GQL_ZENHUB_ISSUES_UPDATED_IN_PERIOD_BY_COLUMN_ASSIGNED_TO_MEMBER: IEvent = {
    id: 'EV_SNAP_GQL_ZENHUB_ISSUES_UPDATED_IN_PERIOD_BY_COLUMN_ASSIGNED_TO_MEMBER',
    info: {
        title: 'ZenHub Issues by Column Assigned to Member Filtered by Update Date',
        description:
            'Issues in the specified ZenHub columns, assigned to the specified member and updated within the current period window.',
        example:
            'With a weekly window, if columns is ["Done"] and username is "alice", from #1 (Done, alice, updated this week), #2 (Done, alice, updated last week) and #3 (Done, bob, updated this week) the event returns #1.',
    },
    fetcherIds: ['FT_SNAP_GQL_ZENHUB_ISSUES'],
    processConfigSchema: z.object({
        columns: columnsSchema,
        username: usernameSchema,
    }),
    process(date, window, fetchs, processConfig): Record<string, unknown>[] {
        const { columns, username } = processConfig as { columns: string[]; username: string };
        const zenhubData = getZenhubData(fetchs);
        const issues = getZenhubIssuesByColumns(zenhubData, columns);

        const from = getPeriodStartDateFromAnchorDateAndPeriod(
            date,
            window.anchorDate,
            window.period,
        );
        const to = new Date(date);

        return issues.filter((issue) => {
            const updatedAt = new Date(issue.updatedAt);
            return (
                updatedAt >= from &&
                updatedAt <= to &&
                issue.assignees.nodes.some((user) => user.login === username)
            );
        });
    },
};
