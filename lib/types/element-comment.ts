export interface CommentEntry {
  id: string;
  text: string;
  createdAt: number;
  /** Who wrote it. Missing on comments from before authors were kept. */
  authorId?: string;
  authorName?: string;
}

/** A thread on one question: the first comment, then its replies. */
export interface ElementComment extends CommentEntry {
  replies?: CommentEntry[];
  /** Set once someone resolves the thread. */
  resolvedAt?: number | null;
}

export interface CommentAuthor {
  id: string;
  name: string;
}

export function createElementComment(
  text: string,
  author?: CommentAuthor | null,
): CommentEntry {
  return {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `c-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    text: text.trim(),
    createdAt: Date.now(),
    ...(author ? { authorId: author.id, authorName: author.name } : {}),
  };
}
