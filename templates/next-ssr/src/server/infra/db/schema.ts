import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// After a change, run `pnpm db:generate --name add_<column>` and then `pnpm db:migrate`.
export const notes = pgTable('notes', {
  id: uuid('id').primaryKey(),
  title: text('title').notNull().unique(),
  // To the millisecond, like a JavaScript Date. PostgreSQL would keep more than a Date can hold.
  createdAt: timestamp('created_at', { withTimezone: true, precision: 3 }).notNull().defaultNow(),
});

export type NoteRow = typeof notes.$inferSelect;
