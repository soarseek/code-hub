import { pgTable, serial, text, varchar, timestamp, boolean, integer, jsonb, index } from 'drizzle-orm/pg-core';
import type { PgTable } from 'drizzle-orm/pg-core';

// 用户表
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 100 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: varchar('password', { length: 255 }).notNull(),
  fullName: varchar('full_name', { length: 255 }),
  bio: text('bio'),
  avatar: varchar('avatar', { length: 500 }),
  location: varchar('location', { length: 100 }),
  website: varchar('website', { length: 255 }),
  company: varchar('company', { length: 255 }),
  followersCount: integer('followers_count').notNull().default(0),
  followingCount: integer('following_count').notNull().default(0),
  publicReposCount: integer('public_repos_count').notNull().default(0),
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  usernameIdx: index('username_idx').on(table.username),
  emailIdx: index('email_idx').on(table.email),
}));

// 仓库表（使用延迟引用避免类型循环）
export let repositories: PgTable;
repositories = pgTable('repositories', {
  id: serial('id').primaryKey(),
  ownerId: integer('owner_id').notNull().references(() => users.id),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  visibility: varchar('visibility', { length: 20 }).notNull().default('public'), // public, private, internal
  language: varchar('language', { length: 50 }),
  starsCount: integer('stars_count').notNull().default(0),
  forksCount: integer('forks_count').notNull().default(0),
  watchersCount: integer('watchers_count').notNull().default(0),
  issuesCount: integer('issues_count').notNull().default(0),
  pullRequestsCount: integer('pull_requests_count').notNull().default(0),
  defaultBranch: varchar('default_branch', { length: 100 }).default('main'),
  homepage: varchar('homepage', { length: 500 }),
  license: varchar('license', { length: 50 }),
  topics: jsonb('topics').$type<string[]>(),
  readme: text('readme'),
  isArchived: boolean('is_archived').notNull().default(false),
  isTemplate: boolean('is_template').notNull().default(false),
  forkedFromId: integer('forked_from_id').references((): any => repositories.id),
  lastCommitSha: varchar('last_commit_sha', { length: 100 }),
  lastCommitAt: timestamp('last_commit_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  ownerIdIdx: index('owner_id_idx').on(table.ownerId),
  nameOwnerIdIdx: index('name_owner_id_idx').on(table.name, table.ownerId),
  visibilityIdx: index('visibility_idx').on(table.visibility),
}));

// 收藏表
export const stars = pgTable('stars', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  userIdRepoIdIdx: index('user_id_repo_id_idx').on(table.userId, table.repositoryId),
}));

// 关注表
export const follows = pgTable('follows', {
  id: serial('id').primaryKey(),
  followerId: integer('follower_id').notNull().references(() => users.id),
  followingId: integer('following_id').notNull().references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  followerIdFollowingIdIdx: index('follower_id_following_id_idx').on(table.followerId, table.followingId),
}));

// Issue 表
export const issues = pgTable('issues', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  authorId: integer('author_id').notNull().references(() => users.id),
  title: varchar('title', { length: 500 }).notNull(),
  body: text('body'),
  number: integer('number').notNull(),
  state: varchar('state', { length: 20 }).notNull().default('open'), // open, closed
  labels: jsonb('labels').$type<Array<{ name: string; color: string }>>(),
  milestone: varchar('milestone', { length: 255 }),
  assigneeId: integer('assignee_id').references(() => users.id),
  commentsCount: integer('comments_count').notNull().default(0),
  reactionsCount: integer('reactions_count').notNull().default(0),
  isLocked: boolean('is_locked').notNull().default(false),
  closedAt: timestamp('closed_at'),
  closedById: integer('closed_by_id').references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  numberRepoIdIdx: index('number_repo_id_idx').on(table.number, table.repositoryId),
  authorIdIdx: index('author_id_idx').on(table.authorId),
  stateIdx: index('state_idx').on(table.state),
}));

// Issue 评论表
export const issueComments = pgTable('issue_comments', {
  id: serial('id').primaryKey(),
  issueId: integer('issue_id').notNull().references(() => issues.id),
  authorId: integer('author_id').notNull().references(() => users.id),
  body: text('body').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  issueIdIdx: index('issue_id_idx').on(table.issueId),
  authorIdIdx: index('author_id_idx').on(table.authorId),
}));

// Pull Request 表
export const pullRequests = pgTable('pull_requests', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  authorId: integer('author_id').notNull().references(() => users.id),
  title: varchar('title', { length: 500 }).notNull(),
  body: text('body'),
  number: integer('number').notNull(),
  state: varchar('state', { length: 20 }).notNull().default('open'), // open, closed, merged
  sourceBranch: varchar('source_branch', { length: 100 }).notNull(),
  targetBranch: varchar('target_branch', { length: 100 }).notNull(),
  sourceRepositoryId: integer('source_repository_id').references(() => repositories.id),
  commitsCount: integer('commits_count').notNull().default(0),
  additionsCount: integer('additions_count').notNull().default(0),
  deletionsCount: integer('deletions_count').notNull().default(0),
  changedFilesCount: integer('changed_files_count').notNull().default(0),
  commentsCount: integer('comments_count').notNull().default(0),
  reviewCommentsCount: integer('review_comments_count').notNull().default(0),
  mergeable: boolean('mergeable').notNull().default(true),
  merged: boolean('merged').notNull().default(false),
  mergedAt: timestamp('merged_at'),
  mergedById: integer('merged_by_id').references(() => users.id),
  mergedCommitSha: varchar('merged_commit_sha', { length: 100 }),
  closedAt: timestamp('closed_at'),
  closedById: integer('closed_by_id').references(() => users.id),
  labels: jsonb('labels').$type<Array<{ name: string; color: string }>>(),
  milestone: varchar('milestone', { length: 255 }),
  assigneeId: integer('assignee_id').references(() => users.id),
  reviewers: jsonb('reviewers').$type<Array<{ userId: number; status: string }>>(),
  isDraft: boolean('is_draft').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  numberRepoIdIdx: index('number_repo_id_idx').on(table.number, table.repositoryId),
  authorIdIdx: index('author_id_idx').on(table.authorId),
  stateIdx: index('state_idx').on(table.state),
}));

// PR 评论表
export const prComments = pgTable('pr_comments', {
  id: serial('id').primaryKey(),
  pullRequestId: integer('pull_request_id').notNull().references(() => pullRequests.id),
  authorId: integer('author_id').notNull().references(() => users.id),
  body: text('body').notNull(),
  path: varchar('path', { length: 500 }),
  position: integer('position'),
  commitId: varchar('commit_id', { length: 100 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  pullRequestIdIdx: index('pull_request_id_idx').on(table.pullRequestId),
  authorIdIdx: index('author_id_idx').on(table.authorId),
}));

// Wiki 页面表
export const wikiPages = pgTable('wiki_pages', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  title: varchar('title', { length: 500 }).notNull(),
  slug: varchar('slug', { length: 500 }).notNull(),
  content: text('content').notNull(),
  authorId: integer('author_id').notNull().references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  repositoryIdSlugIdx: index('repository_id_slug_idx').on(table.repositoryId, table.slug),
}));

// 协作者表
export const collaborators = pgTable('collaborators', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  userId: integer('user_id').notNull().references(() => users.id),
  permission: varchar('permission', { length: 20 }).notNull().default('read'), // read, write, admin
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  userIdIdx: index('user_id_idx').on(table.userId),
  repositoryIdUserIdIdx: index('repository_id_user_id_idx').on(table.repositoryId, table.userId),
}));

// 活动动态表
export const activities = pgTable('activities', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id),
  type: varchar('type', { length: 50 }).notNull(), // push, star, fork, issue, pr, comment, wiki
  repositoryId: integer('repository_id').references(() => repositories.id),
  targetId: integer('target_id'), // issueId, prId, etc.
  targetType: varchar('target_type', { length: 50 }),
  description: text('description'),
  metadata: jsonb('metadata').$type<Record<string, any>>(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('user_id_idx').on(table.userId),
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  typeIdx: index('type_idx').on(table.type),
  createdAtIdx: index('created_at_idx').on(table.createdAt),
}));

// 分支表
export const branches = pgTable('branches', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  name: varchar('name', { length: 100 }).notNull(),
  commitSha: varchar('commit_sha', { length: 100 }).notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  isProtected: boolean('is_protected').notNull().default(false),
  lastCommitMessage: varchar('last_commit_message', { length: 500 }),
  lastCommitAuthor: varchar('last_commit_author', { length: 255 }),
  lastCommitAt: timestamp('last_commit_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  repositoryIdNameIdx: index('repository_id_name_idx').on(table.repositoryId, table.name),
}));

// 标签表
export const tags = pgTable('tags', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  name: varchar('name', { length: 100 }).notNull(),
  commitSha: varchar('commit_sha', { length: 100 }).notNull(),
  message: varchar('message', { length: 500 }),
  author: varchar('author', { length: 255 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  repositoryIdNameIdx: index('repository_id_name_idx').on(table.repositoryId, table.name),
}));

// 发布版本表
export const releases = pgTable('releases', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  authorId: integer('author_id').notNull().references(() => users.id),
  tagName: varchar('tag_name', { length: 100 }).notNull(),
  targetCommitish: varchar('target_commitish', { length: 100 }),
  name: varchar('name', { length: 255 }),
  body: text('body'),
  isDraft: boolean('is_draft').notNull().default(false),
  isPrerelease: boolean('is_prerelease').notNull().default(false),
  assets: jsonb('assets').$type<Array<{ name: string; url: string; size: number }>>(),
  downloadsCount: integer('downloads_count').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  publishedAt: timestamp('published_at'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  repositoryIdTagNameIdx: index('repository_id_tag_name_idx').on(table.repositoryId, table.tagName),
}));

// 通知表
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id),
  type: varchar('type', { length: 50 }).notNull(), // issue, pr, comment, star, fork, mention
  title: varchar('title', { length: 500 }).notNull(),
  body: text('body'),
  repositoryId: integer('repository_id').references(() => repositories.id),
  targetId: integer('target_id'),
  targetType: varchar('target_type', { length: 50 }),
  actorId: integer('actor_id').references(() => users.id),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('user_id_idx').on(table.userId),
  isReadIdx: index('is_read_idx').on(table.isRead),
  createdAtIdx: index('created_at_idx').on(table.createdAt),
}));

// 文件记录表（简化版，实际应该使用 Git）
export const files = pgTable('files', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  branchId: integer('branch_id').references(() => branches.id),
  path: varchar('path', { length: 1000 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  content: text('content'),
  contentHash: varchar('content_hash', { length: 100 }),
  size: integer('size').notNull().default(0),
  language: varchar('language', { length: 50 }),
  commitSha: varchar('commit_sha', { length: 100 }),
  isBinary: boolean('is_binary').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  branchIdIdx: index('branch_id_idx').on(table.branchId),
  pathRepositoryIdIdx: index('path_repository_id_idx').on(table.path, table.repositoryId),
}));

// 提交记录表
export const commits = pgTable('commits', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  sha: varchar('sha', { length: 100 }).notNull(),
  message: varchar('message', { length: 500 }).notNull(),
  authorId: integer('author_id').references(() => users.id),
  authorName: varchar('author_name', { length: 255 }).notNull(),
  authorEmail: varchar('author_email', { length: 255 }).notNull(),
  authorDate: timestamp('author_date').notNull(),
  committerId: integer('committer_id').references(() => users.id),
  committerName: varchar('committer_name', { length: 255 }).notNull(),
  committerEmail: varchar('committer_email', { length: 255 }).notNull(),
  committerDate: timestamp('committer_date').notNull(),
  branchId: integer('branch_id').references(() => branches.id),
  branchName: varchar('branch_name', { length: 100 }),
  addedFilesCount: integer('added_files_count').notNull().default(0),
  modifiedFilesCount: integer('modified_files_count').notNull().default(0),
  deletedFilesCount: integer('deleted_files_count').notNull().default(0),
  additions: integer('additions').notNull().default(0),
  deletions: integer('deletions').notNull().default(0),
  parentShas: jsonb('parent_shas').$type<string[]>(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
  shaIdx: index('sha_idx').on(table.sha),
  authorIdIdx: index('author_id_idx').on(table.authorId),
  createdAtIdx: index('created_at_idx').on(table.createdAt),
}));

// Webhook 表
export const webhooks = pgTable('webhooks', {
  id: serial('id').primaryKey(),
  repositoryId: integer('repository_id').notNull().references(() => repositories.id),
  name: varchar('name', { length: 255 }).notNull(),
  url: varchar('url', { length: 500 }).notNull(),
  secret: varchar('secret', { length: 255 }),
  events: jsonb('events').$type<string[]>().notNull(), // push, issues, pr, etc.
  isActive: boolean('is_active').notNull().default(true),
  lastTriggeredAt: timestamp('last_triggered_at'),
  lastTriggerStatus: varchar('last_trigger_status', { length: 20 }), // success, failed
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  repositoryIdIdx: index('repository_id_idx').on(table.repositoryId),
}));

// 类型导出
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Repository = typeof repositories.$inferSelect;
export type NewRepository = typeof repositories.$inferInsert;
export type Issue = typeof issues.$inferSelect;
export type NewIssue = typeof issues.$inferInsert;
export type PullRequest = typeof pullRequests.$inferSelect;
export type NewPullRequest = typeof pullRequests.$inferInsert;
export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
export type Commit = typeof commits.$inferSelect;
export type NewCommit = typeof commits.$inferInsert;
