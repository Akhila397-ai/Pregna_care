export const toAiMessageDto = (m) => ({
    role: m.role,
    content: m.content,
    createdAt: new Date(m.createdAt).toISOString(),
});
export const toAiChatSummaryDTO = (c) => ({
    id: String(c._id),
    title: c.title,
    updatedAt: new Date(c.updatedAt).toISOString(),
});
export const toAiChatDTO = (c) => ({
    ...toAiChatSummaryDTO(c),
    messages: c.messages.map(toAiMessageDto),
});
//# sourceMappingURL=ai.mapper.js.map