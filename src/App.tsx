import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { TreeSkeleton } from './components/family-tree/DataStates'
import { AppLayout } from './components/layout/AppLayout'
import Events from './pages/Events'
import Home from './pages/Home'
import MemberFamily from './pages/MemberFamily'
import Members from './pages/Members'
import NotFound from './pages/NotFound'

// Trang Cây kéo theo React Flow: tải riêng để trang chủ không phải tải thư viện này.
const Genealogy = lazy(() => import('./pages/Genealogy'))

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="gia-pha" element={
            <Suspense fallback={<TreeSkeleton />}>
              <Genealogy />
            </Suspense>
          } />
        <Route path="thanh-vien" element={<Members />} />
        <Route path="thanh-vien/:id" element={<MemberFamily />} />
        <Route path="su-kien" element={<Events />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
