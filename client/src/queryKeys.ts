// Names for the cached server data, used to read it and to refresh it after a change.
export const queryKeys = {
  currentUser: ['currentUser'],
  conversations: ['conversations'],
  messages: (conversationId: string) => ['messages', conversationId],
  chatbots: ['chatbots'],
  documents: (chatbotId: string) => ['documents', chatbotId],
} as const
