import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  username: text('username').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  avatarUrl: text('avatar_url'),
  interests: text('interests').notNull().default('[]'),
  createdAt: text('created_at').notNull(),
}, (table) => [uniqueIndex('users_username_unique').on(table.username), uniqueIndex('users_email_unique').on(table.email)]);

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: text('expires_at').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [index('sessions_user_idx').on(table.userId), index('sessions_expires_idx').on(table.expiresAt)]);

export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  organizerId: text('organizer_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  eventDate: text('event_date').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  category: text('category').notNull(),
  venue: text('venue').notNull(),
  locationLabel: text('location_label').notNull(),
  latitude: integer('latitude').notNull(),
  longitude: integer('longitude').notNull(),
  capacity: integer('capacity').notNull(),
  coverImage: text('cover_image'),
  checkinCode: text('checkin_code').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [index('events_date_idx').on(table.eventDate), index('events_organizer_idx').on(table.organizerId), index('events_category_idx').on(table.category)]);

export const registrations = sqliteTable('registrations', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['registered', 'waitlisted'] }).notNull(),
  checkedInAt: text('checked_in_at'),
  createdAt: text('created_at').notNull(),
}, (table) => [uniqueIndex('registrations_event_user_unique').on(table.eventId, table.userId), index('registrations_event_status_idx').on(table.eventId, table.status)]);

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [index('messages_event_created_idx').on(table.eventId, table.createdAt)]);
