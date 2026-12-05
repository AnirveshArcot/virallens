import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthPage } from './auth/AuthPage.tsx'
import { ProtectedRoute } from './auth/ProtectedRoute.tsx'
import { ChatPage } from './chat/ChatPage.tsx'
import { DocumentsPage } from './chatbots/DocumentsPage.tsx'
import { NewChatbotPage } from './chatbots/NewChatbotPage.tsx'
import { AppLayout } from './layout/AppLayout.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />

      {/* Everything below requires a logged-in user. */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<ChatPage />} />
          <Route path="c/:conversationId" element={<ChatPage />} />
          <Route path="bots/new" element={<NewChatbotPage />} />
          <Route path="bots/:chatbotId" element={<ChatPage />} />
          <Route path="bots/:chatbotId/documents" element={<DocumentsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
