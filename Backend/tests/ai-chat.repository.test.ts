import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";

import aiChatModel from "../src/models/aiChat.model.js";
import { AiChatRepository } from "../src/repositories/aiChat/implementation/aiChat.repository.js";
import { ROUTES } from "../src/constants/routes.js";

test("AiChatRepository.findByIdForUser queries using userId (not userid) and isDeleted: false", async () => {
  const repo = new AiChatRepository();
  const originalFindOne = aiChatModel.findOne;
  let capturedFilter: Record<string, unknown> | null = null;

  aiChatModel.findOne = ((filter: Record<string, unknown>) => {
    capturedFilter = filter;
    return Promise.resolve(null);
  }) as unknown as typeof aiChatModel.findOne;

  try {
    const chatId = new Types.ObjectId().toString();
    const userId = new Types.ObjectId().toString();

    await repo.findByIdForUser(chatId, userId);

    assert.ok(capturedFilter);
    assert.ok((capturedFilter as Record<string, unknown>)._id instanceof Types.ObjectId);
    assert.ok((capturedFilter as Record<string, unknown>).userId instanceof Types.ObjectId);
    assert.equal((capturedFilter as Record<string, unknown>).userid, undefined);
    assert.equal((capturedFilter as Record<string, unknown>).isDeleted, false);
  } finally {
    aiChatModel.findOne = originalFindOne;
  }
});

test("AiChatRepository.listByUser queries userId, selects title, and sorts by updatedAt", async () => {
  const repo = new AiChatRepository();
  const originalFind = aiChatModel.find;
  let capturedFilter: Record<string, unknown> | null = null;
  let capturedSelect: unknown = null;
  let capturedSort: Record<string, unknown> | null = null;

  aiChatModel.find = ((filter: Record<string, unknown>) => {
    capturedFilter = filter;
    return {
      select: (fields: unknown) => {
        capturedSelect = fields;
        return {
          sort: (sortSpec: Record<string, unknown>) => {
            capturedSort = sortSpec;
            return {
              limit: async () => [],
            };
          },
        };
      },
    };
  }) as unknown as typeof aiChatModel.find;

  try {
    const userId = new Types.ObjectId().toString();
    await repo.listByUser(userId);

    assert.ok(capturedFilter);
    assert.ok((capturedFilter as Record<string, unknown>).userId instanceof Types.ObjectId);
    assert.equal((capturedFilter as Record<string, unknown>).userid, undefined);
    assert.equal((capturedFilter as Record<string, unknown>).isDeleted, false);
    assert.equal(capturedSelect, "title createdAt updatedAt");
    assert.deepEqual(capturedSort, { updatedAt: -1 });
  } finally {
    aiChatModel.find = originalFind;
  }
});

test("AiChatRepository.softDelete filters by _id, userId, isDeleted: false and sets isDeleted: true", async () => {
  const repo = new AiChatRepository();
  const originalUpdateOne = aiChatModel.updateOne;
  let capturedFilter: Record<string, unknown> | null = null;
  let capturedUpdate: Record<string, unknown> | null = null;

  aiChatModel.updateOne = ((filter: Record<string, unknown>, update: Record<string, unknown>) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return Promise.resolve({ modifiedCount: 1 });
  }) as unknown as typeof aiChatModel.updateOne;

  try {
    const chatId = new Types.ObjectId().toString();
    const userId = new Types.ObjectId().toString();
    const deleted = await repo.softDelete(chatId, userId);

    assert.equal(deleted, true);
    assert.ok(capturedFilter);
    assert.ok((capturedFilter as Record<string, unknown>)._id instanceof Types.ObjectId);
    assert.ok((capturedFilter as Record<string, unknown>).userId instanceof Types.ObjectId);
    assert.equal((capturedFilter as Record<string, unknown>).isDeleted, false);
    assert.deepEqual(capturedUpdate, { $set: { isDeleted: true } });
  } finally {
    aiChatModel.updateOne = originalUpdateOne;
  }
});

test("ROUTES.AI.CHAT_DETAIL matches /chats/:chatId used by frontend GET and DELETE requests", () => {
  assert.equal(`${ROUTES.AI.BASE}${ROUTES.AI.CHAT_DETAIL}`, "/api/ai/chats/:chatId");
});
