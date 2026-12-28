import { AnimatePresence } from 'motion/react'
import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { AppLayout } from './components/layout/AppLayout'
import { OverviewPage } from './pages/OverviewPage'
import { AgentPage } from './pages/AgentPage'
import { DiscoveryPage } from './pages/DiscoveryPage'
import { LeadsPage } from './pages/LeadsPage'
import { DecisionMakersPage } from './pages/DecisionMakersPage'
import { OutreachPage } from './pages/OutreachPage'
import { EvaluationPage } from './pages/EvaluationPage'

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/agent" element={<AgentPage />} />
        <Route path="/discovery" element={<DiscoveryPage />} />
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/decision-makers" element={<DecisionMakersPage />} />
        <Route path="/outreach" element={<OutreachPage />} />
        <Route path="/evaluation" element={<EvaluationPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <AppLayout>
            <AnimatedRoutes />
          </AppLayout>
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  )
}
