import { Routes, Route } from 'react-router-dom';
import IntroPage from '@/pages/IntroPage';
import CreatePage from '@/pages/CreatePage';
import DisplayWallPage from '@/pages/DisplayWallPage';
import AdminPage from '@/pages/AdminPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<IntroPage />} />
      <Route path="/create" element={<CreatePage />} />
      <Route path="/display" element={<DisplayWallPage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  );
}
